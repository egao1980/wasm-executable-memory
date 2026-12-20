(asdf:defsystem "wasm-pair-check"
  :description "Research demo for checking straight-line Wasm substitutions"
  :depends-on ("wasm-protocol" "sat-protocol" "sat-backend-dpll" "sat-backend-cdcl"
               "sat-protocol/conformance")
  :serial t
  :components ((:file "symbolic") (:file "bit-vectors") (:file "verify"))
  :in-order-to ((asdf:test-op (asdf:test-op "wasm-pair-check/tests"))))

(asdf:defsystem "wasm-pair-check/tests"
  :depends-on ("wasm-pair-check" "rove")
  :components ((:file "tests"))
  :perform (asdf:test-op (op c)
             (unless (uiop:symbol-call :rove :run c)
               (error "Verifier tests failed"))))
