# Reproduce the extraction in a Lisp image

Use a scratch copy of this directory as the working directory. Evaluate in CL-USER, in order, with the four systems available to ASDF. The export names are assigned after inspecting the bytecode. The selection of roots and the state scan are specific to this module. There are no function imports, so the ordinal in the function list is its Wasm index. For other inputs one must account for imports, typed blocks, reference instructions, indirect calls, initializers and all index spaces.

## Inspect types and operations

```lisp
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(defparameter *engine* (make-instance 'wasm-backend-lisp:lisp-engine))
(defparameter *source-bin* #p"squoosh_resize_bg.wasm")
(defparameter *original* (stack-wasm:validate-module (stack-wasm:read-wasm *source-bin*)))
(defparameter *fields* (rest (first (stack-wasm:wat-forms *original* :style :flat))))
@@include(pipelines/resize/fields-of.md)@@(defparameter *functions* (fields-of 'func))
(defparameter *types* (fields-of 'type))
(list (length *functions*) (length *types*) (fields-of 'elem) (subseq (first *functions*) 0 12))

@@include(pipelines/resize/direct-calls.md)@@(loop for f in *functions* for i from 0
      do (format t "~&~d t~d ~d ~s ~s~%" i (second (second f)) (length f) (direct-calls f) (state-ops f)))
```

## Query dependencies and table membership

```lisp
(defparameter *analysis*
  (stack-logic:make-program
   :facts (append
           (loop for f in *functions* for id from 0 append
             (append (list `(defined ,id))
                     (loop for dest in (direct-calls f) collect `(edge ,id ,dest))
                     (loop for op in (state-ops f) collect `(uses ,id ,op))))
           (loop for elem in (fields-of 'elem) append
             (loop for item in (cddddr elem) collect `(table-target ,(third item)))))
   :rules '((rule (depends ?x ?y) :- (edge ?x ?y))
            (rule (depends ?x ?y) :- (edge ?x ?z) (depends ?z ?y))
            (rule (needs-state ?x) :- (uses ?x ?op))
            (rule (needs-state ?x) :- (depends ?x ?y) (uses ?y ?op))
            (rule (closed-fn ?x) :- (defined ?x) (not (needs-state ?x)))
            (rule (closed-target ?x) :- (closed-fn ?x) (table-target ?x)))))
@@include(pipelines/resize/ids-for.md)@@(defparameter *closed* (ids-for '(closed-fn ?id)))
(list *closed* (ids-for '(closed-target ?id)) (ids-for '(depends 29 ?id)) (ids-for '(depends 54 ?id)) (length (ids-for '(table-target ?id))))
```

## Remap direct calls and type indices, then validate and write

The stateful selection keeps all three data segments, the initial memory size and the stack global for IDs 29, 4 and 61. The reference adds exports to the full module. The Node check verifies that the bytes before and after the export section match the published binary.

```lisp
(defparameter *out-dir* #p"./")
@@include(pipelines/resize/emit-module.md)@@(defparameter *labels* '((23 . "catmull_rom") (24 . "mitchell") (29 . "lanczos3") (31 . "unit_to_byte") (44 . "max_prefer_first") (46 . "bias_trunc") (52 . "low_byte_to_unit") (54 . "triangle") (62 . "multiply") (63 . "divide") (64 . "first") (65 . "one") (66 . "noop")))
@@include(pipelines/resize/extract-set.md)@@(list (extract-set "filters" '(23 24 54))
      (extract-set "channels" '(31 52))
      (extract-set "lanczos" '(29) t)
      (extract-set "closed" *closed*)
      (emit-module "reference" (append *fields* (loop for (i . name) in *labels* collect `(export ,name (func ,i)))) nil))
```

## Compose the new client and invoke it

```lisp
(emit-module "sample"
  '((import "filters" "catmull_rom" (func $weight (param i32 f32) (result f32)))
    (import "channels" "low_byte_to_unit" (func $unit (param i32) (result f32)))
    (import "channels" "unit_to_byte" (func $byte (param f32) (result i32)))
    (func $tap (param i32 f32) (result f32)
      (f32.mul (call $unit (local.get 0)) (call $weight (i32.const 0) (local.get 1))))
    (func (export "sample") (param $a i32) (param $b i32) (param $c i32) (param $d i32) (param $t f32) (result i32)
      (call $byte
        (f32.add
          (f32.add
            (call $tap (local.get $a) (f32.add (local.get $t) (f32.const 1)))
            (call $tap (local.get $b) (local.get $t)))
          (f32.add
            (call $tap (local.get $c) (f32.sub (local.get $t) (f32.const 1)))
            (call $tap (local.get $d) (f32.sub (local.get $t) (f32.const 2)))))))))

@@include(pipelines/resize/load-artifact.md)@@(let* ((filters (load-artifact "filters.wasm"))
       (channels (load-artifact "channels.wasm"))
       (lanczos (load-artifact "lanczos.wasm"))
       (sample (load-artifact "sample.wasm"
                `(("filters" . ,(bind-exports filters "catmull_rom"))
                  ("channels" . ,(bind-exports channels "low_byte_to_unit" "unit_to_byte"))))))
  (list (loop for x in '(0.0 0.25 0.5 0.75 1.0)
              collect (first (stack-wasm:invoke sample "sample" (list 0 0 255 255 x) :fuel 10000)))
        (stack-wasm:invoke lanczos "lanczos3" '(0 0.5) :fuel 10000)))
```

The first result is (0 51 127 203 255). The second is the f32 result from the independent Lanczos module. Run `node verify.mjs` for differential checks and formula comparisons.
