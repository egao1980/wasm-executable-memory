(asdf:defsystem "wasm-retrieval-run"
  :description "Replay the private Wasm retrieval experiment from a frozen corpus."
  :version "0.1.0"
  :depends-on ("asdf-wasm" "wasm-protocol" "wasm-backend-lisp" "cl-ppcre"
               "rag-protocol" "llm-protocol-openai" "event-backend-libuv" "http-backend-async"))
