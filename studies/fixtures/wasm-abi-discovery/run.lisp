(require :asdf)
(asdf:load-asd (truename "toolkit/wasm-analysis-tools.asd"))
(asdf:load-system "wasm-analysis-tools/abi")
(in-package #:wasm-analysis-tools/abi)

(asdf:load-system "cl-ppcre")

(load "challenge.lisp")
(ensure-directories-exist "adapters/out")
(ensure-directories-exist "bank/out")
(format t "~&Profiling and lookup ~s~%" (a-all #'a-generate))
(uiop:run-program '("node" "verify.mjs") :output t :error-output t)
