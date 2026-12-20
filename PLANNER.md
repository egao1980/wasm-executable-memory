# External planner

The first stage admits the approved scalar subset and recovers nontrivial expressions from the Wasm bytes. The second stage decodes a selected routine from the running image, folds the hot binding and asks stack-logic to minimize estimated operations with a guard. It preserves a generic fallback.

The [planner implementation](verification/tools/pipelines/active/am-decode.lisp) comes from the pinned toolkit. The demo creates a fresh context at each stage.

```lisp
(wasm-analysis-tools/active:with-context ()
  (ecase (parse-integer (uiop:getenv "CROSS_STAGE"))
    (7 (print (wasm-analysis-tools/active:am-mine)))
    (8 (print (wasm-analysis-tools/active:am-jit)))))
```
