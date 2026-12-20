(require :asdf)
(asdf:load-asd (truename "wasm-retrieval-run.asd"))
(asdf:load-system "wasm-retrieval-run")
(progn
  (load "pipeline.lisp")
  (load "api/loops.lisp"))

(in-package #:wasm-analysis.loops)
(cond
 ((member "rebuild" (uiop:command-line-arguments) :test #'equal)
  (when (uiop:getenv "SOURCE_ROOT")
   (m-generate (uiop:ensure-directory-pathname (truename (uiop:getenv "SOURCE_ROOT")))))
  (mapc #'m-build *variants*))
 ((member "embed" (uiop:command-line-arguments) :test #'equal)
  (assert (not (directory "vectors/*.sexp")) () "Move existing vectors aside for a new model run.")
  (m-replay (we-client (or (uiop:getenv "EMBEDDING_BASE_URL") (error "Set EMBEDDING_BASE_URL."))
                       (or (uiop:getenv "ENV_FILE") (error "Set ENV_FILE.")))))
 (t (m-replay)))
