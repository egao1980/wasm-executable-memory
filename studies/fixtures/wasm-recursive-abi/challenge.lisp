(in-package #:wasm-analysis-tools/recursive-abi)
;; Challenge side. Each decoder reads its fields from the wire, then advances
;; to the enclosed record. Guarded header lengths are part of this corpus.
(defun r-foreign (layout id)
  (let ((v (assoc 'v layout)) (a (assoc 'a layout)) (multi (assoc 'm layout)) (unionp (assoc 'u layout)))
    (with-output-to-string (s)
      (flet ((line (fmt &rest args) (apply #'format s fmt args) (terpri s)))
        (line "(func (export \"f\") (param $p i32) (param $n i32) (result i32)
     (local $src i32) (local $dst i32) (local $aux i32) (local $vec i32)
     (local $rows i32) (local $i i32) (local $j i32) (local $row i32) (local $r i32)")
        (line "local.get $n i32.const 64 i32.gt_u if unreachable end")
        (loop for (op k) in layout do
          (ecase op
            (v (line "local.get $p i32.load local.get $n i32.ne if unreachable end
         local.get $p i32.const ~d i32.add local.tee $vec local.get $n i32.add local.set $p" k))
            (a (line "local.get $p i32.load local.get $n i32.ne if unreachable end
         local.get $p i32.const 4 i32.add local.tee $rows local.get $n i32.const ~d i32.mul i32.add local.set $p" k))
            (u (line "local.get $p i32.load local.get $n i32.const 1 i32.and i32.ne if unreachable end
         local.get $p i32.load if
           local.get $p i32.load offset=8 local.tee $src local.get $n i32.add
           local.get $p i32.load offset=4 i32.ne if unreachable end
         else local.get $p i32.load offset=4 local.set $src end
         local.get $p i32.const ~d i32.add local.get $p i32.load i32.const 8 i32.mul i32.add local.set $p" k))
            (m (line "local.get $p i32.load offset=4 local.get $n i32.ne if unreachable end
         local.get $p i32.load local.set $aux local.get $p i32.const ~d i32.add local.set $p" k))))
        (unless unionp (line "local.get $p i32.load local.set $src"))
        (line "local.get $p i32.load offset=4 local.set $dst")
        (unless multi (line "local.get $p i32.load offset=8 local.set $aux"))
        (dolist (name '("src" "dst" "aux"))
          (line "local.get $~a i32.const 2048 i32.sub i32.const 57952 i32.gt_u if unreachable end" name))
        (line "local.get $src local.get $dst local.get $n call $f~d local.set $r" id)
        (line "block loop local.get $i local.get $n i32.ge_u br_if 1")
        (if a
            (line "local.get $rows local.get $i i32.const ~d i32.mul i32.add local.tee $row
        i32.load local.tee $j local.get $n i32.ge_u if unreachable end" (second a))
            (line "local.get $i local.set $j"))
        (line "local.get $aux local.get $j i32.add
      local.get $dst local.get $j i32.add i32.load8_u
      local.get $~a local.get $j i32.add i32.load8_u i32.add" (if v "vec" "src"))
        (line "~a i32.add i32.store8" (if a "local.get $row i32.load offset=4" "local.get $src local.get $j i32.add i32.load8_u"))
        (line "local.get $i i32.const 1 i32.add local.set $i br 0 end end local.get $r)")))))
(defun r-extract (module id out layout)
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
      ~a)" (nreverse parts) (r-foreign layout id)))
          (app (stack-wasm:read-wat text)))
    (stack-wasm:validate-module app)
    (stack-wasm:write-wasm app :stream out :names nil :comments nil))))

(defun r-layout (path seed)
 (loop for op in path for i from 0
  for b = (ldb (byte 1 (+ 5 (* i 3))) seed)
  collect (list op (ecase op
    (v (+ 4 (* 8 b))) (u (+ 8 (* 4 b))) (m (+ 8 (* 8 b)))
    (a (if (equal path '(v a m u)) 24 (+ 8 (* 8 b))))))))
(defun r-generate ()
 (let ((counter 0))
  (with-open-file (s (mx "key.csv") :direction :output :if-exists :supersede)
   (write-line "bank,index,opaque,convention,layout" s)
   (loop for b in *variants* for v from 0
     for mod = (stack-wasm:read-wasm (asdf-wasm:module-bytes "loop-assets" b) :names nil :comments nil)
     for names = (m-shuffle (coerce (loop for j below 84 collect j) 'vector) (+ 34731 (* 717 v)))
     do
      (flet ((id (j)
        (stack-wasm:idx-value (stack-wasm:export-index
          (find (mf j) (stack-wasm:module-exports mod) :key #'stack-wasm:export-name :test #'equal)))))
       (when (zerop v)
        ;; Blind calibration, all four singletons and a subset of ordered pairs.
        (loop for path in '((a) (u) (v) (m) (v a) (v u) (a u) (u v) (m u) (u a) (a v) (a m))
         do (loop for plan in (remove-duplicates
              (loop for i below 65 collect (r-layout path (* i 7127))) :test #'equal)
            do (r-extract mod (id (mod counter 60))
                (mx (format nil "training/t~3,'0d.wasm" (incf counter))) plan))))
       (loop for j below 84
        for label = (format nil "~a-z~3,'0d" b (aref names j))
        for path = (nth (mod (+ j v) 6) '((v a) (u m) (v u m) (a u v) (m u a v) (v a m u)))
        for plan = (r-layout path (mod (* 16807 (+ 421 (* 607 j) (* 563 v))) 2147483647))
        do (r-extract mod (id j) (mx (format nil "bank/~a.wasm" label)) plan)
           (r-emit plan "oracle" label)
           (format s "~a,~d,~a,~(~{~a~}~),~a~%" b j label path (r-tag plan))))))
  counter))

(defun r-stress-generate ()
 (with-open-file (s (mx "stress-key.csv") :direction :output :if-exists :supersede)
  (write-line "bank,index,opaque,convention,layout" s)
  (loop for b in *variants* for v from 0
   for mod = (stack-wasm:read-wasm (asdf-wasm:module-bytes "loop-assets" b) :names nil :comments nil)
   do
    (dotimes (i 14)
     (let* ((j (+ i (* v 14)))
            (id (stack-wasm:idx-value (stack-wasm:export-index
             (find (mf j) (stack-wasm:module-exports mod) :key #'stack-wasm:export-name :test #'equal)))))
      (loop for group in '(repeat gap double) for k from 0
        for label = (format nil "s~3,'0d" (mod (+ 17 (* 43 (+ j (* k 84)))) 252))
        for path = (if (eq group 'repeat) '(v a m u v) '(v a m u))
        for plan = (r-layout path (* 7919 (+ 61 j (* 279 k))))
        do
         (case group
          (gap (setf (second (assoc 'a plan)) 20))
          (double (setf (second (assoc 'v plan)) 20)))
         (r-extract mod id (mx (format nil "stress/~a.wasm" label)) plan)
         (r-emit plan "extra-controls" label)
         (format s "~a,~d,~a,~(~a~),~a~%" b j label group (r-tag plan))))))))
