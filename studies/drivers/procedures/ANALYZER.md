# Rebuilding the experiment

Evaluate each block sequentially in the pipeline package selected by the first block with SBCL 2.6.11, wasm-backend-lisp 0.10.0 and logic-backend-datalog 0.8.0 available via ASDF. The experiment uses the public stack-wasm API. The expression bank and prior expression-only builds come from the previous learning curve run. Change *out-dir* in the first block to the absolute directory pathname of a fresh copy of the extracted folder, including its trailing slash. The output directories 01 through 12 and catalogs/ must exist. The rebuild writes only the new procedure plans, catalog modules, linked binaries and TSVs. Run the Node.js checks in README.md afterwards. The typed tree matching and linking logic assume the layouts of this corpus.

## Reconstruct the original expression snapshots

Uses only the original bank and the corresponding earlier expression catalogs. Checks admission in sequence and constructs prefix plans without overwriting the original observations.

```lisp

(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(load "pipeline.lisp")
(load "api/procedures.lisp")
(in-package #:wasm-analysis.procedures)

(defvar *fields* nil)
(defparameter *out-dir* #p"./")
(defparameter *inbox* #p"inbox/")
(defparameter *bank-index* (make-hash-table :test 'equal))
(defparameter *bank-whole* (make-hash-table :test 'equal))
(defparameter *memory-list* '("fragments" "shared" "kernels" "closed" "channels" "filters" "lanczos" "clamp8" "expressions" "catalog" "brotli" "lz4"))
(index-bank)



(defparameter *curve-home* *out-dir*)
(defparameter *history* (make-hash-table))
(defparameter *step* 0)
(setf (gethash 0 *history*) *bank-index*)
(defvar *curve-plans* (make-hash-table))
(clrhash *curve-plans*)
(defvar *d*) (defvar *dm*) (defvar *dk*) (defvar *known*) (defvar *key-id*) (defvar *real-fields*)
(list *step* (hash-table-count (gethash 0 *history*)))
(loop for i from 1 to 12 do (curve-score i) (curve-admit i))
(loop for n from 10 to 12 collect (curve-panel n 9))
```

## Scan folded WAT from earlier providers, then each masked target

The order of the seed list establishes attribution for repeated sequences. Candidates in the same target cannot serve one another. Counts during this phase include candidates awaiting type validation.

```lisp
(defparameter *proc-home* *curve-home*)
(defparameter *seed-list* '("resize" "photon" "A" "B" "C" "D" "E"))
(defparameter *procedures* (make-hash-table :test 'equal))
(defparameter *matches-p* (make-hash-table))
(defparameter *snapshots-p* (make-hash-table))
(mapcar #'proc-scan *seed-list*)
(loop for i from 1 to 12 collect (proc-scan i))
```

## Infer signatures, select sites and export provider catalogs

The selection gives priority to longer exact sequences. It excludes a candidate if it overlaps an accepted procedure or only partially covers an existing expression. Earlier seed providers are materialized for matches in this corpus. The 12 new providers export all type-accepted, previously unseen forms.

```lisp
(maphash (lambda (k v) (setf (cddr v) (list k))) *procedures*)
(defparameter *pdefs* (make-hash-table :test 'equal))
(p-filter)
(defparameter *proc-plans* (make-hash-table :test 'equal))
(p-gather)
(defparameter *proc-name* (make-hash-table :test 'equal))
(p-store)
```

## Read back executable procedures and link clean and instrumented builds

The linker verifies that normalized terms in the target and catalog agree, including memory immediates. It emits both regular and instrumented variants. It preserves original relative branch depths and restores every changed caller local via Wasm multi-value results.

```lisp
(defparameter *proc-code* (make-hash-table :test 'equal))
(p-load)
(loop for i from 1 to 12 collect (p-build i))
```
