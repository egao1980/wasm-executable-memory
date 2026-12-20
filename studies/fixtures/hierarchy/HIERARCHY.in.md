# Rebuild the composition experiment

Run the previous flat/INDUCTION.md transcript first in a single live SBCL image. Set the absolute directory paths in those transcripts as described there. Keep the previous output in flat/. Set *h-home* in the first block below to the absolute path of this directory ending in a slash. Use a clean copy with linked/01 through linked/12 and harness/ present. The following is the experiment's CL-USER transcript. No external library source code is needed for inference.

## 1. Read the 497 kernels and reconstruct when each became available

```lisp
(defparameter *h-home* #p"./")
(defparameter *h-lib* (make-hash-table :test 'equal))
(defparameter *h-fast* (make-hash-table :test 'equal))
(defparameter *h-info* nil)
(defparameter *h-funcs* nil)
@@include(pipelines/hierarchy/h-linear.md)@@(h-load)
```

## 2. Find child occurrences

```lisp
(defparameter *h-locs* (make-hash-table :test 'equal))
@@include(pipelines/hierarchy/h-scan.md)@@(loop for i from 1 to 12 collect (h-scan i))
(mapcar #'h-scan *seed-list*)
```

## 3. Mine pairs and type-check their interfaces

```lisp
(defparameter *h-parents* (make-hash-table :test 'equal))
(defparameter *h-cands* (make-hash-table))
(defparameter *h-query* (make-hash-table :test 'equal))
@@include(pipelines/hierarchy/h-type.md)@@(h-mine-all)
```

## 4. Require earlier support and account for displaced ranges

```lisp
(defparameter *h-current* nil)
(defparameter *h-arm* "online")
@@include(pipelines/hierarchy/h-prior.md)@@(mapcar #'h-count '("online" "warm" "two"))
```

## 5. Choose sites and generate real child calls

```lisp
@@include(pipelines/hierarchy/h-single.md)@@(mapcar #'h-stats '("rescan" "online" "warm"))
```

## 6. Link the workloads

```lisp
@@include(pipelines/hierarchy/h-link.md)@@(loop for i from 1 to 12 collect (h-build i))
```

## 7. Read back the binaries and export parents

```lisp
@@include(pipelines/hierarchy/h-read.md)@@(h-package)
```

## 8. Record supporting examples in the other modules

```lisp
@@include(pipelines/hierarchy/h-evidence.md)@@(h-evidence)
```

For the application compiler and checker continue with harness/BUILD.md. All builds are supplied as Wasm binaries.
