# Executable map contracts

This notebook is the build input. The launcher extracts the Lisp blocks and runs them in order. The planner consumes only a request binary and bank/catalog.wasm. Run from the extracted directory. The compiler reads trusted local files. Use an isolated copy for new experiments.

## Start in CL-USER

```lisp
(require :asdf)
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(in-package :cl-user)
```

## Read, validate and emit Wasm

```lisp
(defparameter *map-home* (truename #P"./"))
@@include(pipelines/contracts/map-path.md)@@```

## Derive the exact affine form on the input cube

```lisp
@@include(pipelines/contracts/map-bounds.md)@@```

## Enumerate permutations and choose a route with Datalog

```lisp
@@include(pipelines/contracts/map-options.md)@@```

## Link selected functions and emit the frame loop

```lisp
@@include(pipelines/contracts/map-run-prefix.md)@@```

## Recheck the compiled module against the contract and catalog

```lisp
@@include(pipelines/contracts/map-check.md)@@```

## Generate an exhaustive Wasm comparison test

```lisp
@@include(pipelines/contracts/map-tests.md)@@```

## Experiment

The following are fixtures and negative controls. Only this section knows about the particular color conversion. A custom build skips this section entirely.

```lisp
(defparameter *map-yuv* '((16839 33059 6420 1081344 16)
                          (-9719 -19081 28800 8421376 16)
                          (28800 -24116 -4684 8421376 16)))
(list (map-request "rgb" *map-yuv*)
      (map-request "bgr-gray" '((6420 33059 16839 1081344 16)))
      (map-request "missing" '((1 2 1 2 2)))
      (map-request "unsafe" '((16839 33059 6420 2147483647 16))))

(let ((bank (map-bank)))
 (list (map-plan "rgb" bank) (map-plan "bgr-gray" bank)
    (mapcar (lambda (row) (map-options row bank)) (map-spec "rgb"))
    (handler-case (map-plan "missing" bank) (error (e) (princ-to-string e)))
    (handler-case (map-plan "unsafe" bank) (error (e) (princ-to-string e)))))
(list (map-build "rgb" "convert") (map-build "bgr-gray" "gray"))
(car (last (map-fields (map-read "convert") 'func)))
(list (map-attest "rgb" "convert") (map-attest "bgr-gray" "gray"))
(list (map-tests "rgb" "test-rgb") (map-tests "bgr-gray" "test-bgr-gray"))
@@include(pipelines/contracts/map-rejected.md)@@(map-experiment)
```

## Driver

A custom invocation takes two local stems without extensions. For example, pass rgb and output. Both a verifier and the compiled app are emitted. The verifier reads the contract itself as an import at runtime.

```lisp
(let ((spec (uiop:getenv "MAP_REQUEST")) (out (uiop:getenv "MAP_OUTPUT")))
 (when (and spec (plusp (length spec)))
  (print (map-plan spec))
  (print (map-build spec out))
  (print (map-attest spec out))
  (print (map-tests spec (concatenate 'string "test-" out)))
  (terpri)))
```
