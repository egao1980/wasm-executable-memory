(require :asdf)
(asdf:load-asd (truename "wasm-retrieval-run.asd"))
(asdf:load-system "wasm-retrieval-run")
(progn
  (load "pipeline.lisp")
  (load "api/embeddings.lisp"))

(in-package #:wasm-analysis.embeddings)
(cond ((member "rebuild" (uiop:command-line-arguments) :test #'equal) (we-rebuild))
      ((member "embed" (uiop:command-line-arguments) :test #'equal)
       (assert (not (directory "vectors/b*.sexp")) () "Move the saved vectors aside first.")
       (we-replay (we-client (or (uiop:getenv "EMBEDDING_BASE_URL") (error "Set EMBEDDING_BASE_URL."))
                             (or (uiop:getenv "ENV_FILE") (error "Set ENV_FILE.")))))
      (t (we-replay)))
