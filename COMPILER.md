# Compiler support

stage.sh evaluates the Lisp examples below with the public stack-wasm API.

```lisp

(require :asdf)
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(in-package :cl-user)
(defparameter *map-home* (truename #P"./"))
(defun map-path (stem ext) (merge-pathnames (concatenate 'string stem ext) *map-home*))
(defun map-read (stem)
 (let ((mod (stack-wasm:validate-module (stack-wasm:read-wasm (map-path stem ".wasm")))))
   (cdar (stack-wasm:wat-forms mod :style :flat))))
(defun map-fields (fields kind) (remove-if-not (lambda (x) (eq (car x) kind)) fields))
(defun map-emit (stem fields)
 (let ((m (stack-wasm:validate-module (stack-wasm:read-wat-forms (list (cons 'module fields))))))
  (stack-wasm:write-wasm m :stream (map-path stem ".wasm"))
  (with-open-file (out (map-path stem ".wat") :direction :output :if-exists :supersede)
    (write-string (stack-wasm:write-wat m :style :flat) out))
  (map-read stem)
  (list stem (length (stack-wasm:write-wasm m)))))
(defun map-signature (n m)
 (append (make-list n :initial-element '(param i32)) (when (plusp m) (list (cons 'result (make-list m :initial-element 'i32))))))
(defun map-body (f n m)
 (assert (and (eq (first f) 'func) (eq (car (second f)) 'type)
             (equal (subseq (cddr f) 0 (+ n (min m 1))) (map-signature n m))))
 (nthcdr (+ n (min m 1) 2) f))

(defparameter *cx* *map-home*)
(defparameter *copcodes*
 '((:add i32.add) (:sub i32.sub) (:mul i32.mul) (:and i32.and) (:or i32.or)
   (:xor i32.xor) (:shl i32.shl) (:shr i32.shr_u) (:sar i32.shr_s) (:lt i32.lt_s)
   (:gt i32.gt_s) (:eq i32.eq) (:if select)))
(defun cx-size (x)
 (if (atom x) 0 (1+ (reduce #'+ (cdr x) :key #'cx-size :initial-value 0))))
(defun cx-parts (x)
 (when (consp x)
   (cons x (loop for z in (cdr x) append (cx-parts z)))))
(defun cx-name (x) (let ((*print-pretty* nil)) (prin1-to-string x)))
(defun cx-fn (n body)
 `(func (param ,@(make-list n :initial-element 'i32)) (result i32) ,@body))
(defun cx-primitive (op)
 (case op
   (:abs (cx-fn 1 '(i32.const 0 local.get 0 i32.sub local.get 0 local.get 0 i32.const 0 i32.lt_s select)))
   ((:min :max) (cx-fn 2 `(local.get 0 local.get 1 local.get 0 local.get 1
                   ,(if (eq op :min) 'i32.lt_s 'i32.gt_s) select)))))
(defun cx-code (tree links)
 (labels ((emit (x)
     (cond ((integerp x) (list 'i32.const x))
           ((atom x) (list 'local.get (or (position x '(:x :y :z :a :b :c)) (error "bad variable"))))
           ((eq (first x) :arg) (list 'local.get (second x)))
           ((eq (first x) :invoke)
             (append (loop for y in (cddr x) append (emit y)) (list 'call (or (position (second x) links :test #'equal) (error "bad call")))))
           ((eq (first x) :if) (append (emit (third x)) (emit (fourth x)) (emit (second x)) '(select)))
           (t (let ((op (first x)))
               (append (loop for y in (rest x) append (emit y))
                 (if (cx-primitive op) (list 'call (or (position op links) (error "missing primitive")))
                    (list (or (second (assoc op *copcodes*)) (error "unsupported ~a" op))))))))))
    (emit tree)))
```

## Minimize the estimated cost with Datalog

```lisp
(defparameter *cx-min* (make-hash-table :test #'equal))
(defun cx-lowest (costs)
 (or (gethash costs *cx-min*)
  (setf (gethash costs *cx-min*)
    (let ((p (stack-logic:make-program)))
      (stack-logic:add-rules p
       '((rule (cheapest ?c) :- (aggregate :min ?c ?x (option ?i ?x)))
         (rule (pick ?j) :- (cheapest ?c) (aggregate :min ?j ?i (option ?i ?c)))))
      (stack-logic:update p :assert (loop for c in costs for i from 0 collect (list 'option i c)))
      (cdaar (stack-logic:query p '(pick ?i)))))))
```
