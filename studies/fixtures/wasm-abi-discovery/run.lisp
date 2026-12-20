(require :asdf)
(asdf:load-asd (truename "wasm-retrieval-run.asd"))
(asdf:load-system "wasm-retrieval-run")
(progn
  (load "pipeline.lisp")
  (load "api/abi.lisp"))

(in-package #:wasm-analysis.abi)

(load "challenge.lisp")
(ensure-directories-exist "adapters/out")
(ensure-directories-exist "bank/out")
(format t "~&Profiling and lookup ~s~%" (a-all #'a-generate))
(uiop:run-program '("node" "verify.mjs") :output t :error-output t)
