;;; Compare two TSVs emitted by the V8 reference and Lisp harness.
(require :asdf)
(in-package #:cl-user)

(defun median (values)
  (let* ((ordered (sort (copy-list values) #'<))
         (n (length ordered)))
    (/ (+ (nth (floor n 2) ordered) (nth (floor (1- n) 2) ordered)) 2d0)))

(defun nanos (s)
  (destructuring-bind (whole fraction) (uiop:split-string s :separator ".")
    (+ (parse-integer whole) (/ (parse-integer fraction) (expt 10 (length fraction))))))

(defun compare-series (left right)
  (with-open-file (v8 left)
    (with-open-file (cl right)
      (loop for a = (read-line v8 nil) for b = (read-line cl nil)
            while (or a b) collect
        (let ((x (uiop:split-string a :separator '(#\Tab)))
              (y (uiop:split-string b :separator '(#\Tab))))
          (assert (= 7 (length x) (length y)))
          (assert (equal (subseq x 0 5) (subseq y 0 5)))
          (let ((v (nanos (seventh x))) (l (nanos (seventh y))))
            (assert (eq (plusp v) (plusp l)))
            (list (first x) (fifth x) v l (and (plusp v) (/ l v)))))))))

(defun summary (label rows)
  (let ((timed (remove-if-not #'fifth rows)))
    (format t "~A~C~D~C~D~C~D~C~D" label #\Tab (length rows) #\Tab
            (count "trap" rows :test #'equal :key #'second) #\Tab
            (count "write" rows :test #'equal :key #'second) #\Tab (length timed))
    (when timed
      (dolist (key (list #'third #'fourth #'fifth))
        (format t "~C~,2F" #\Tab (median (mapcar key timed)))))
    (terpri)))

(destructuring-bind (left right) (uiop:command-line-arguments)
  (let ((pairs (compare-series left right)))
    (assert pairs)
    (format t "study~Ccases~Ctraps~Cchanged~Ctimed~Cv8_ns~Clisp_ns~Cmedian_ratio~%"
            #\Tab #\Tab #\Tab #\Tab #\Tab #\Tab #\Tab)
    (dolist (id (remove-duplicates (mapcar #'first pairs) :test #'equal :from-end t))
      (summary id (remove id pairs :test-not #'equal :key #'first)))
    (summary "all" pairs)
    (summary "invoke" (remove-if (lambda (x) (member (second x) '("write" "trap") :test #'equal)) pairs))
    (summary "restore+invoke" (remove "write" pairs :key #'second :test-not #'equal))))
