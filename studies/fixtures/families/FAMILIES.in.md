# Rebuilding the Wasm adapters

Use a copy of this bundle. The starting point is the prior experiment in baseline/. In one CL-USER image evaluate baseline/ANALYZER.md with *out-dir* set to that baseline directory. Then evaluate baseline/SEMANTIC.md in the same image. Use its supplied validated.sexp, or first regenerate it with node semantic.mjs inside baseline/.

From the top level of the new bundle run `node infer.mjs --strict` and `node infer.mjs`. These commands produce the two local S-expressions used below. Read only locally generated trusted inputs. Set *fx-home* in the first block to the absolute path of this new bundle including its trailing slash. Keep *proc-home* pointing to its baseline/ subdirectory. Keep linked/01 through linked/12 present. Run the blocks below in order. All compiled artifacts are also supplied.

## 1. Learn constant slots and locate candidates

```lisp
(defparameter *fx-home* #p"./")
(defparameter *fx-options* (make-hash-table :test 'equal))
(defparameter *fx-locations* (make-hash-table))
(defparameter *fx-current* nil)
(defparameter *fx-affine* (with-open-file (s (merge-pathnames "adapters.sexp" *fx-home*)) (let ((*read-eval* nil)) (read s))))
@@include(pipelines/families/fx-mask.md)@@(fx-learn)
@@include(pipelines/families/fx-locate.md)@@(fx-locate)
```

## 2. Select additional ranges over the previous plan

```lisp
@@include(pipelines/families/fx-select.md)@@(loop for i from 1 to 12 collect (fx-pick i (1- i)))
```

## 3. Generate guards, kernels, adapters and tracing

```lisp
@@include(pipelines/families/fx-name.md)@@(fx-test)
```

## 4. Link growing and fixed-memory targets

```lisp
@@include(pipelines/families/fx-link.md)@@(loop for i from 1 to 12 collect (fx-build i))
```

## 5. Link the disjoint-only control

```lisp
(let* ((*fx-affine* (with-open-file (s (merge-pathnames "strict-adapters.sexp" *fx-home*)) (let ((*read-eval* nil)) (read s))))
       (*fx-options* (make-hash-table :test 'equal))
       (*fx-locations* (make-hash-table)))
 (fx-learn)
 (fx-locate)
 (fx-test "strict-kernels")
 (loop for id from 1 to 12 do
   (let ((*sx-current* (make-hash-table :test 'equal)) (*fx-current* (make-hash-table :test 'equal)))
    (fx-link id (1- id) "strict" nil)
    (fx-link id (1- id) "strict" t)
    (let ((*sx-shadow* t)) (fx-link id (1- id) "strict" t))))
 :done)
```

## 6. Verify code readback and export the independent module

```lisp
@@include(pipelines/families/fx-verify-lift.md)@@(fx-library)
(loop for i from 1 to 12 sum (fx-check i))
```

Run the Node validation commands in README.md to measure the regenerated modules. The strict-control.json and strict-extra.json snapshots are retained as regression checks. Wasm memory.size uses implicit memory 0 on readback.
