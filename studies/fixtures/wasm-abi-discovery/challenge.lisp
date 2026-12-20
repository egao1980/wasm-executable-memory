(in-package #:wasm-analysis-tools/abi)
;; Benchmark generator. Only the evaluator sees the key and constructs trial pools.
(defun a-foreign (kind slots id)
  (let* ((packed (eq kind :pack)) (out (eq kind :out))
         (n (position #\n slots)))
    (labels ((wire-get (c)
               (if (and packed (char/= c #\n))
                   (format nil "local.get 0 ~a i32.wrap_i64" (if (= 1 (position c slots)) "i64.const 32 i64.shr_u" ""))
                   (format nil "local.get ~d" (if packed 1 (position c slots))))))
      (assert n)
      (format nil "(func (export \"f\") (param ~a) ~a (local i32)
    ~a ~a local.tee ~d i32.const 64 i32.gt_u if unreachable end
    ~a ~a ~a local.get ~d call $f~d ~a)"
              (cond (packed "i64 i32") (out "i32 i32 i32 i32") (t "i32 i32 i32"))
              (if out "" "(result i32)") (wire-get #\n)
              (case kind (:end (concatenate 'string (wire-get #\x) " i32.sub")) (:scale2 "i32.const 1 i32.shr_u") (:scale4 "i32.const 2 i32.shr_u") (:scale8 "i32.const 3 i32.shr_u") (t ""))
              (if packed 2 (length slots))
              (if out (wire-get #\r) "") (wire-get #\x) (wire-get #\y) (if packed 2 (length slots)) id
              (if out "i32.store" "")))))
(defun a-extract (module id out kind slots)
 ;; Resolve direct calls by original function index. The names disappear on assembly.
 (let ((todo (list id)) (seen nil) (parts nil))
   (loop while todo for k = (pop todo) unless (member k seen) do
     (push k seen)
     (let* ((fn (elt (stack-wasm:module-funcs module) k))
            (wat (stack-wasm:write-wat fn :style :flat))
            (body (cl-ppcre:regex-replace-all "\\(type [0-9]+\\) " wat "")))
       (assert (not (cl-ppcre:scan "call_indirect|memory.init|table\\.|global\\.(get|set) [1-9]" body)))
       (cl-ppcre:do-register-groups (dep) ("\\bcall (\\d+)" body)
         (pushnew (parse-integer dep) todo))
       (push (format nil "(func $f~d ~a" k
               (cl-ppcre:regex-replace-all "\\bcall (\\d+)" (subseq body 6) "call $f\\1")) parts)))
   (let* ((text (format nil "(module
      (memory (export \"memory\") 2 2)
      (global (export \"sp\") (mut i32) (i32.const 131072))
      ~{~a~%~}
      ~a)" (nreverse parts) (a-foreign kind slots id)))
          (app (stack-wasm:read-wat text)))
    (stack-wasm:validate-module app)
    (stack-wasm:write-wasm app :stream out :names nil :comments nil))))
(defun a-generate ()
  (with-open-file (s (mx "key.csv") :direction :output :if-exists :supersede)
    (write-line "bank,index,opaque,convention,layout" s)
    (loop for b in *variants* for v from 0
          for m = (stack-wasm:read-wasm (asdf-wasm:module-bytes "loop-assets" b) :names nil :comments nil)
          for names = (m-shuffle (coerce (loop for j below 84 collect j) 'vector) (+ 331 (* v 937)))
          for order = (m-shuffle (coerce (loop for j below 84 collect j) 'vector) (+ 7771 (* v 131)))
          do
      (loop for j below 84
       for e = (find (mf j) (stack-wasm:module-exports m) :key #'stack-wasm:export-name :test #'equal)
       for id = (stack-wasm:idx-value (stack-wasm:export-index e))
       for label = (format nil "~a-z~3,'0d" b (aref names j))
       for family = (nth (mod (+ v j) 6) '(:plain :swap :end :scale :out :pack))
       for kind = (if (eq family :scale) (nth (mod (floor j 6) 3) '(:scale2 :scale4 :scale8)) family)
       for slots = (case kind
                     (:plain "xyn")
                     (:pack (if (evenp (aref order j)) "xyn" "yxn"))
                     (otherwise (m-shuffle (copy-seq (if (eq kind :out) "xynr" "xyn")) (+ 943 (* 7927 (aref order j)) (* v 43)))))
       do (when (and (eq kind :swap) (equal slots "xyn")) (setf slots "ynx"))
          (a-extract m id (mx (format nil "bank/~a.wasm" label)) kind slots)
          (format s "~a,~d,~a,~(~a~),~a~%" b j label kind slots))))
  :generated)
