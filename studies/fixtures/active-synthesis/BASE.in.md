# Synthesis from byte relations

Run sh build.sh inside this directory to replay the experiment or sh build.sh request-stem output-stem to synthesize from a specific binary. In the second mode the launcher completely omits the Experiment section. Only the numeric catalog and the Wasm loop pool are needed alongside the request. The previous frame compiler, TSV labels and prior outputs are never loaded by the planner. See README.md for domain and limitations.

## Public Wasm API and integer expressions

```lisp
(require :asdf)
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(in-package :cl-user)
(defparameter *map-home* (truename #P"./"))
@@include(pipelines/discovery/map-path.md)@@```

## Recognize side effects and extract loop control

```lisp
@@include(pipelines/discovery/disc-transfer.md)@@(defparameter *disc-dir* *map-home*)
@@include(pipelines/discovery/disc-tail.md)@@```

## Evaluate the byte relation on affine domains

```lisp
@@include(pipelines/discovery/dv.md)@@```

## Infer streams and check them for arbitrary lengths

```lisp
@@include(pipelines/discovery/disc-sample.md)@@```

## Search one or two mathematical functions and ordered partitions

```lisp
@@include(pipelines/discovery/disc-leaves.md)@@```

## Choose temporary values, emit passes and rank candidates

```lisp
@@include(pipelines/discovery/disc-uses.md)@@```

## Bind transfer arguments and choose a staging route

```lisp
@@include(pipelines/discovery/disc-move.md)@@```

## Apply the effect guard and check the emitted code

```lisp
@@include(pipelines/discovery/disc-guard.md)@@```

## Experiment

```lisp
@@include(pipelines/discovery/disc-make.md)@@(disc-requests)
(print (disc-experiment))
@@include(pipelines/discovery/disc-trace.md)@@(disc-traces)
```

## Driver

```lisp
(let ((request (uiop:getenv "MAP_REQUEST")) (out (uiop:getenv "MAP_OUTPUT")))
 (when (and request (plusp (length request)))
   (multiple-value-bind (loops stats copies) (disc-loops)
     (print stats)
     (print (disc-build request out (map-bank) loops :copies copies))
     (terpri))))
```
