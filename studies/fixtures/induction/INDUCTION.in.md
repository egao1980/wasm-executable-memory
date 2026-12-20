# Rebuilding the induction extension

Use a fresh copy of the bundle. Follow prior/FAMILIES.md to reconstruct the previous SBCL session, in CL-USER, with the public stack-wasm API and the prior experiment paths set in its three transcripts. Keep *proc-home* pointing at prior/baseline/, and *fx-home* at prior/. Set *u-home* in the first block below to the absolute directory containing this file, including the final slash. Keep the twelve output directories under linked/. Evaluate each block in order in that same image. Use only trusted local inputs.

## 1. Index typed procedures

```lisp
(defparameter *u-home* #p"./")
(defparameter *u-index* (make-hash-table :test 'equal))
(defparameter *u-groups* (make-hash-table :test 'equal))
(defparameter *u-order* (append *seed-list* (loop for i from 1 to 12 collect i)))
@@include(pipelines/induction/u-source.md)@@(u-index)
```

## 2. Fit each model using earlier binaries

```lisp
(defparameter *u-fits* (make-hash-table :test 'equal))
(defparameter *u-bank* (make-hash-table :test 'equal))
(defparameter *u-locations* (make-hash-table))
(defparameter *u-current* nil)
(defparameter *u-loop-only* nil)
@@include(pipelines/induction/u-bindings.md)@@(u-train)
```

## 3. Locate non-overlapping replacements

```lisp
@@include(pipelines/induction/u-locate.md)@@(u-locate)
@@include(pipelines/induction/u-select.md)@@(u-totals)
```

## 4. Generate parameterized kernels and adapters

```lisp
(defparameter *u-names* nil)
(defparameter *u-seed* (make-hash-table :test 'equal))
(defparameter *u-seed-locs* (make-hash-table))
@@include(pipelines/induction/u-fixed.md)@@(u-fixed)
@@include(pipelines/induction/u-kernel.md)@@(hash-table-count *u-seed*)
```

## 5. Link the full, loop-only and frozen runs

```lisp
@@include(pipelines/induction/u-link.md)@@(loop for i from 1 to 12 collect (u-build i))
```

## 6. Build the literal and independent-parameter comparisons

```lisp
(defparameter *u-literals* (make-hash-table :test 'equal))
(defparameter *u-lit-locs* (make-hash-table))
(defparameter *u-free* (make-hash-table :test 'equal))
(defparameter *u-free-locs* (make-hash-table))
@@include(pipelines/induction/u-raw-view.md)@@(u-controls)
(loop for i from 1 to 12 collect (u-control-build i))
```

## 7. Check linked instruction bodies and export adapters

```lisp
@@include(pipelines/induction/u-check-body.md)@@(u-package)
```

## 8. Disable all predefined family substitutions

```lisp
@@include(pipelines/induction/u-only.md)@@(loop for i from 1 to 12 collect (u-only i))
```

The final package is made from the growing run in step 7. The independent control in step 8 has no predefined copy, fill or constant-lifting family calls. All precompiled runs are already included. Run the commands in README.md for workload replay and the tests.
