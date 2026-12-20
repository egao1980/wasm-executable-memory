# Analyzer transcript and rebuild

Use SBCL 2.6.11 in CL-USER with the public ASDF systems wasm-backend-lisp 0.10.0 and logic-backend-datalog 0.8.0 available. Use a scratch copy of this folder and an absolute directory pathname with a trailing slash for *out-dir*. The transcript retains the internal function names from the single-library experiments. The initial provider list explicitly excludes s01 through s12. The extra files may be omitted before starting.

1. Evaluate the first block in order. It initializes the two expression indexes at the original bank. The growing index begins as snapshot 0.
2. For n from 1 through 12, evaluate `(curve-score n)` in the same image with n replaced by the current integer. The scorer reads only the current masked.wasm and previous memory. In the scratch directory run `node score.mjs 01` with the corresponding two-digit ID. That command runs the probes, checks the chain of inputs and outputs, locks the plans and places the new catalog in bank/. Only on success evaluate `(curve-admit n)`. Admission reads the executable catalog, verifies its keys and restores priority for all previous keys. Subsequent targets see it. No future provider enters an earlier snapshot.
3. Evaluate the second block. With the three panel directories present, run `(loop for n from 10 to 12 collect (curve-panel n 9))` before using any unmasked files. This plans all extra historical checkpoints.
4. Supply the stripped.wasm files. These are originals with custom sections removed and the original Code bytes, API and data preserved. Run `(loop for n from 1 to 12 collect (curve-relink n))`. Rebuilding the targets checks each original body against the corresponding masked body, imports typed provider exports, adjusts function references, adds counters to the instrumented builds only and validates the emitted modules.
5. Run the checks in README.md. The initial/ folder preserves the first-pass evidence. The replay uses the final byte-preserving masked input for step 10. In a subsequent trial the old manifests must be kept separate from the new evidence.

## Scoring and admission

```lisp

(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")

(defvar *fields* nil)
@@include(pipelines/resize/fields-of.md)@@(defparameter *out-dir* #p"./")
@@include(pipelines/blind/emit-module.md)@@(defparameter *inbox* #p"inbox/")
@@include(pipelines/heldout/anon-scan.md)@@(defparameter *bank-index* (make-hash-table :test 'equal))
(defparameter *bank-whole* (make-hash-table :test 'equal))
(defparameter *memory-list* '("fragments" "shared" "kernels" "closed" "channels" "filters" "lanczos" "clamp8" "expressions" "catalog" "brotli" "lz4"))
@@include(pipelines/heldout/mod-fields.md)@@(index-bank)



(defparameter *curve-home* *out-dir*)
(defparameter *history* (make-hash-table))
(defparameter *step* 0)
(setf (gethash 0 *history*) *bank-index*)
(defvar *curve-plans* (make-hash-table))
(clrhash *curve-plans*)
(defvar *d*) (defvar *dm*) (defvar *dk*) (defvar *known*) (defvar *key-id*) (defvar *real-fields*)
@@include(pipelines/curve/occ.md)@@(list *step* (hash-table-count (gethash 0 *history*)))
```

## Checkpoints and relinking

```lisp
@@include(pipelines/curve/link-bank.md)@@```
