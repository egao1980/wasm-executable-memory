(require :asdf)
(asdf:load-system "wasm-analysis-tools/harness")
(load (merge-pathnames "native.lisp" *load-truename*))
(destructuring-bind (mode root output &rest ids) (uiop:command-line-arguments)
  (assert (equal mode "replay"))
  (wasm-executable-memory/native:run
   root output
   (or ids (coerce (wasm-analysis-tools/study:read-json
                    (wasm-analysis-tools/study:child-path root "index.json")) 'list))))
