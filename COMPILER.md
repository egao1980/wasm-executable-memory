# Compiler support

The pinned Common Lisp [active synthesis API](verification/tools/api/active.lisp) provides the compiler and planner. The small demo uses the same package as the full active-synthesis study.

```lisp
(require :asdf)
(asdf:load-asd (truename "verification/tools/wasm-analysis-tools.asd"))
(asdf:load-system "wasm-analysis-tools/active")
```
