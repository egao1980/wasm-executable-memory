# Compiler support

The pinned Common Lisp [active synthesis API](verification/tools/api/active.lisp) provides the compiler and planner. The small demo uses the same package as the full active-synthesis study.

```lisp
(require :asdf)
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(load "verification/tools/pipeline.lisp")
(load "verification/tools/api/active.lisp")
```
