(require :asdf)
(asdf:load-asd (truename "wasm-retrieval-run.asd"))
(asdf:load-system "wasm-retrieval-run")
(progn
  (load "pipeline.lisp")
  (load "api/grammar.lisp"))

(in-package #:wasm-analysis.grammar)
(dolist (path '("bank/out" "loose/out" "adapters/out" "oracle/out"))
 (ensure-directories-exist path))
(m-load-assets)
(g-generate)
(format t "~&~s~%" (list (g-profile) (g-grammar) (g-search)))
(uiop:run-program '("node" "verify.mjs") :output t :error-output t)
