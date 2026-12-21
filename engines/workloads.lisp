;;; Measure complete verifiers after the engine and its libraries are available.
(require :asdf)
(asdf:load-system "wasm-analysis-tools/harness")
(load (merge-pathnames "native.lisp" *load-truename*))

(defun v8-seconds (dir script)
  ;; Dynamic import includes reading, instantiation and verification. Leave
  ;; stdout for the existing driver's log. Time is the last line on stderr.
  (multiple-value-bind (out err)
      (uiop:run-program
       (list "node" "--input-type=module" "-e"
             "const t=process.hrtime.bigint();await import('./'+process.argv[1]);console.error(String(process.hrtime.bigint()-t))"
             script)
       :output t :error-output :lines :directory dir)
    (declare (ignore out))
    (/ (parse-integer (car (last err))) 1d9)))

(defun lisp-seconds (id dir script)
  (let ((start (get-internal-real-time)))
    (assert (wasm-executable-memory/native:dispatch id (list "node" script) dir))
    (/ (- (get-internal-real-time) start) (float internal-time-units-per-second 1d0))))

(destructuring-bind (base out) (uiop:command-line-arguments)
  (with-open-file (table out :direction :output :if-exists :error)
    (format table "study~Ctrial~Cv8_s~Clisp_s~%" #\Tab #\Tab #\Tab)
    (dolist (id '("wasm-reuse" "resize-discovery" "blind-study" "learned-embeddings"))
      (let ((dir (uiop:ensure-directory-pathname (wasm-analysis-tools/study:child-path base id)))
            (script (if (equal id "learned-embeddings") "crosscheck.mjs" "verify.mjs")))
        (loop for trial from 1 to 3 do
          (let (v l)
            (flet ((node () (setf v (v8-seconds dir script)))
                   (native () (setf l (lisp-seconds id dir script))))
              (if (oddp trial) (progn (node) (native)) (progn (native) (node))))
            (format table "~A~C~D~C~,6F~C~,6F~%" id #\Tab trial #\Tab v #\Tab l)
            (finish-output table)))))))
