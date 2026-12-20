(require :asdf)
(asdf:load-asd (truename "wasm-retrieval-run.asd"))
(asdf:load-system "wasm-retrieval-run")
(progn
  (load "pipeline.lisp")
  (load "analysis.lisp")
  (load "api/interfaces.lisp"))

(in-package #:wasm-analysis.interfaces)
(dolist (dir '("opaque" "metered" "compiled" "blind"))
  (ensure-directories-exist (format nil "~a/out" dir)))
(od-run)
