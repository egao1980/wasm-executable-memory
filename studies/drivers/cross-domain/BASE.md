# Synthesis from byte relations

Run sh build.sh inside this directory to replay the experiment or sh build.sh request-stem output-stem to synthesize from a specific binary. In the second mode the launcher completely omits the Experiment section. Only the numeric catalog and the Wasm loop pool are needed alongside the request. The previous frame compiler, TSV labels and prior outputs are never loaded by the planner. See README.md for domain and limitations.

## Public Wasm API and integer expressions

```lisp
(require :asdf)
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(load "pipeline.lisp")
(load "api/cross-domain.lisp")
(in-package #:wasm-analysis.cross-domain)
(defparameter *map-home* (truename #P"./"))
```

## Recognize side effects and extract loop control

```lisp
(defparameter *disc-dir* *map-home*)
```

## Evaluate the byte relation on affine domains

```lisp
```

## Infer streams and check them for arbitrary lengths

```lisp
```

## Search one or two mathematical functions and ordered partitions

```lisp
```

## Choose temporary values, emit passes and rank candidates

```lisp
```

## Bind transfer arguments and choose a staging route

```lisp
```

## Apply the effect guard and check the emitted code

```lisp
```

## Experiment

```lisp
(disc-requests)
(print (disc-experiment))
(disc-traces)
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
