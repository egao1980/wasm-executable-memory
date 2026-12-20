(require :asdf)
(asdf:load-asd (truename "wasm-retrieval-run.asd"))
(asdf:load-system "wasm-retrieval-run")
(progn
  (load "pipeline.lisp")
  (load "api/recursive-abi.lisp"))

(in-package #:wasm-analysis.recursive-abi)

(load "challenge.lisp")
(dolist (dir '("bank" "oracle" "training" "stress" "extra-controls" "adapters"))
 (ensure-directories-exist (format nil "~a/out" dir)))
(m-load-assets)
(format t "~&Calibration modules ~d~%" (r-generate))
(format t "~&Discovery ~s~%" (r-bank))
(format t "~&Retrieval ~s~%" (r-search))
(r-stress-generate)
(format t "~&Further tests ~s~%" (r-stress))
(uiop:run-program '("node" "verify.mjs") :output t :error-output t)
