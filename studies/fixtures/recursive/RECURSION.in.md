# Recursive synthesis notebook

Run sh replay.sh in a scratch copy. The launcher imports the common code before the Experiment heading in engine/BUILD.md, along with disc-make from that notebook. No previous task driver runs during synthesis. A fresh SBCL process for each round must reconstruct the available memory from checked artifacts on disk.

## Freeze the arithmetic requests

```lisp
(defparameter *rr* *map-home*)
(defparameter *rounds*
 '(((1 1 0) (1 0 -1) (1 1 1) (1 1 -1) (0 2 1) (0 1 -2) (2 0 1) (1 -1 0))
   ((2 1 0) (2 2 1) (1 2 2) (2 1 -2) (1 -1 2) (1 2 -3) (1 -2 1) (3 -1 0))
   ((3 2 2) (3 3 2) (2 3 -3) (3 2 -2) (1 -3 3) (1 4 1) (5 1 1) (0 3 -5))
   ((4 3 2) (5 3 -2) (2 5 0) (2 -3 1) (3 4 3) (1 1 4) (2 -1 -1) (2 1 1)
     (1000 1 0) (1001 0 1) (1002 0 0) (1003 0 0))))
@@include(pipelines/recursive/rr-name.md)@@```

## Recover intermediate arithmetic from admitted code

```lisp
(defparameter *seeds* '("convert" "compact" "mix" "staged" "unshared" "reverse" "different" "separate"))
@@include(pipelines/recursive/rr-path.md)@@```

## Bounded synthesis, deeper comparison and admission

```lisp
@@include(pipelines/recursive/rr-deep-index.md)@@```

## Holdout, coefficient grid and auxiliary transform

```lisp
@@include(pipelines/recursive/rr-curve.md)@@```

## Build and match nested scalar specifications

```lisp
@@include(pipelines/recursive/rr-expression.md)@@```

## Relocate and link whole applications

```lisp
@@include(pipelines/recursive/rr-relocate.md)@@```

## Count alternative routes and try a deeper search on misses

```lisp
@@include(pipelines/recursive/rr-count-paths.md)@@```

## Run one stage

```lisp
(let ((stage (parse-integer (uiop:getenv "RECURSIVE_STAGE"))))
 (case stage
   (1 (rr-requests) (print (rr-round 1)))
   ((2 3 4) (print (rr-round stage)))
   (5 (print (rr-curve)) (print (rr-grid)) (print (rr-packed)) (rr-work-requests) (print (rr-extended)))
   ((6 7 8) (print (rr-job (- stage 5))) (when (= stage 8) (rr-count-paths)))
   (otherwise (error "Unknown stage"))))
```
