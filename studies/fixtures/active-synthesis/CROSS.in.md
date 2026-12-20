# Cross-domain compiler notebook

Use replay.sh in a scratch copy. It combines the initial Wasm API and loop mining blocks of BASE.md from the previous experiment with this file. Each stage is isolated by a fresh SBCL process. Only verified training IDs can contribute expression fragments. The observational search runs separately in probe.mjs. All Lisp blocks below are executable.

## The pure integer subset and its lowering

```lisp
(defparameter *cx* *map-home*)
(defparameter *copcodes*
 '((:add i32.add) (:sub i32.sub) (:mul i32.mul) (:and i32.and) (:or i32.or)
   (:xor i32.xor) (:shl i32.shl) (:shr i32.shr_u) (:sar i32.shr_s) (:lt i32.lt_s)
   (:gt i32.gt_s) (:eq i32.eq) (:if select)))
@@include(pipelines/cross-domain/cx-decode.md)@@```

## Learn parameterized fragments and minimize expression size with Datalog

```lisp
@@include(pipelines/cross-domain/cx-holes.md)@@(defparameter *cx-min* (make-hash-table :test #'equal))
@@include(pipelines/cross-domain/cx-lowest.md)@@```

## Build clean and instrumented applications

```lisp
@@include(pipelines/cross-domain/cx-deps.md)@@```

## Construct the observation-only bank and recompile its winners

```lisp
@@include(pipelines/cross-domain/cx-probe-items.md)@@```

## Persist the bank and disable recursive calls for comparison

```lisp
@@include(pipelines/cross-domain/cx-package.md)@@```

## Rebuild with the older catalog or with primitives alone

```lisp
@@include(pipelines/cross-domain/cx-controls.md)@@```

## Entry

```lisp
@@include(pipelines/retrieval/sr-bank.md)@@(case (parse-integer (uiop:getenv "CROSS_STAGE"))
 (6 (print (sr-bank)))
 ((7 8) nil)
 ((1 2 3) (print (cx-round (parse-integer (uiop:getenv "CROSS_STAGE")))))
 (4 (print (cx-round 4)) (print (cx-probe-bank)) (print (cx-audit)) (print (cx-controls)))
 (5 (print (cx-probe-build)))
 (otherwise (error "Bad stage")))
```
