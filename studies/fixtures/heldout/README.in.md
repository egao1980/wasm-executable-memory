# Executable memory on an unseen Wasm binary

Open **heldout.html** locally in a WebAssembly-capable browser. Select EN or RU. Two embedded Wasm modules run the byte comparison offline. The other figures come from the captured experiment.

## How to repeat the checks

From this extracted directory, using Node.js (tested on v26.15.0), run the following in order. There are no package dependencies.

```sh
node audit.mjs
node match.mjs
node verify.mjs
node audit.mjs
```

The first audit validates the frozen inputs and evidence. Matching regenerates candidates.tsv. Verification regenerates evidence.json from the actual Wasm modules. The final audit compares imports, selected sites, thresholds, hashes and measured coverage. The console captures are in matching.txt and results.txt. Optional independent validation uses `for f in bank/*.wasm *.wasm; do wasm-tools validate "$f" || exit 1; done`.

## Blind prediction and correction

A separate selector chose the fourth sample. Analysis received only D.wasm. It contains no exports, start, module or function names, nonempty import strings, custom sections or data payloads. Structural information including code, signatures, segment offsets and numerical constants remains. The original Code section was preserved exactly. The selector revealed the mapping after before-reveal.md, matches and hashes were recorded. The prediction of Brotli was my interpretation of the constants. The matcher finds code correspondences. No source or JS wrapper was used.

**Correction to before-reveal.md** — the frozen prediction is preserved verbatim. The first broad selection traversed all known expressions, inadvertently admitting five single multiplications. Requiring membership in the two-operation inventory changes 275 helpers to 274, 1,437 sites to 1,432 and 7,623 instructions to 7,608. All binaries, plan tables and reported coverage here use the corrected selection. The narrower plans and the 306 distinct matches were unaffected.

## Results

| Independent build | Imported helpers | Replaced sites | Original functions | Original instructions in matches | Sites reached | Helpers reached | Added bytes |
|---|---:|---:|---:|---:|---:|---:|---:|
| full, at least two ops | 274 | 1,432 | 336 | 7,608 | 818 | 145 | 1,939 |
| medium, at least three ops | 61 | 190 | 82 | 1,339 | 73 | 28 | 654 |
| curated, previously selected only | 5 | 6 | 5 | 42 | 4 | 3 | 58 |

The bank contains ten modules, including two full catalogs from prior experiments. The broad plan drew 1,345 sites from the Resize and Photon catalog, 84 from the JPEG, Zstandard and WebP catalog and three from shared.wasm. A different selection can expose nested matches. Never sum these plans. The curated plan tests reuse if we had retained only the previously selected helpers.

There are 944 defined functions, ten imports and 181,148 disassembled instructions including end markers and excluding local declarations. Of 1,263 unique eligible forms, 306 (24.23%) had a typed structural match after local renumbering. Of those, 237 have only two operations. The initial 3,664 occurrences contain nested subtrees. Keeping the outermost eligible expressions yields 2,803 sites spanning 16,401 instructions in 475 functions. Keeping the outermost known expressions yields 7,608 instructions, 46.39% of that eligible region and 4.20% of the entire code. The latter includes local reads and constants. The replacements still need 4,125 instructions for arguments and calls. The byte changes above exclude dependencies. We did not benchmark performance.

Two complete leaf bodies matched, a no-op and a shift-count calculation. We recovered no complete codec. The most interesting exercised four-operation example was `expressions.f1641` in Photon function 82, recovered as `shapes.f231` in Brotli function 37. A 64-bit XOR followed by trailing-zero count and a right shift counts equal bytes from the low end. The four replacements at sites 406 through 409 ran 229,810 times during compression. This establishes reuse of a computation without identifying its source-level ancestry.

## Reading the evidence

- `bank/` and bank.sha256 freeze earlier outputs. The analyzer indexes 6,243 distinct expression keys including small utilities. No D material enters that bank. The hash manifest uses paths relative to the parent of this directory.
- `shapes.tsv` records typed WAT, frequency and a preferred old export. shapes.wasm exports the forms with names f0, f1 and so on. `probes.tsv` maps each occurrence to original locals and its independent probe in probes.wasm. The exact 1,564 occurrences passed 4,096 comparisons each, including edge cases. They include nested matches.
- `candidates.tsv` contains 638 cross-form pairs from a separate search allowing argument permutations. Of these, 81 pairs covering 59 additional forms survived more tests. These remain conjectures. No deployed substitution relies on these samples.
- `original.wasm` is the unmodified build identified in mapping.json. The masked module cannot perform the original task because it lacks data and the interface. After reveal, the relinker checks the function bodies and restores the original environment. It imports typed bank functions, shifts direct function indices, rewrites exports and element references and replaces pure subtrees with argument reads plus a call. The rewriter and host adapter target this particular module layout and ABI.
- `full.tsv`, `medium.tsv` and `curated.tsv` map calls to original function indices, shape IDs, exports and instruction counts. Each corresponding Wasm build uses the unchanged bank exports and the original host API. The companion instrumented builds coverage, medium-coverage and curated-coverage additionally call test.hit with a site number before each helper call. IDs are local to a build.
- `verify.mjs` supplies a minimal JS host to exercise one-shot compression and decompression. Each of the three clean builds and its instrumented twin produced the original bytes on 12 fixtures at 12 quality levels. Each passed 288 decode checks on streams from Node and from itself. Node also decoded every Wasm output. The full build reached 818 sites in 221 functions and made 216,850,089 calls on this workload. The remaining 614 sites were never reached. Streaming, malformed inputs, all possible values and general equivalence are outside this evidence.
- The real result for an agent harness is that a compact selected bank had limited reach. Retaining searchable expressions added substantial recognition. Preserve typed expressions, input contracts, provenance and counterexamples separately from the decision to import them in production.

## Provenance

The new sample is brotli-wasm 3.0.1 (Apache-2.0), package/pkg.web/brotli_wasm_bg.wasm. See mapping.json and D-LICENSE. D.wasm is masked. All plan, coverage, probe and shape binaries are experimental derivatives. The bank contains earlier extracted artifacts from @jsquash/resize 2.1.1, @silvia-odwyer/photon 0.3.3, @jsquash/jpeg 1.6.0, @bokuweb/zstd-wasm 0.0.28 and webp-wasm 1.0.6, plus the synthetic clamp8 example. See notices/ and notices/previous-inputs.json. The Zstandard package declared MIT and shipped no separate wrapper license. The Zstandard and WebP codec notices obtained upstream may postdate the binaries. Check attribution and licensing before redistribution.

## Rebuilding from the frozen bank

The following is the experiment transcript for SBCL 2.6.11 in CL-USER with ASDF systems wasm-backend-lisp 0.10.0 and logic-backend-datalog 0.8.0 available. Evaluate the forms sequentially in a scratch image. Use a fresh output directory containing a copy of bank/ and D.wasm and set *out-dir* to its absolute directory pathname with a trailing slash. Supply original.wasm only at the reveal boundary. Copy the JS checks, manifests, prediction and mapping into that directory for the tests above. The replay in a separate output directory reproduced every generated Wasm, TSV and coverage result byte for byte.

```lisp

(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")

(defvar *fields* nil)
@@include(pipelines/resize/fields-of.md)@@(defparameter *out-dir* #p"./")
@@include(pipelines/blind/emit-module.md)@@(defparameter *inbox* #p"inbox/")
@@include(pipelines/heldout/anon-scan.md)@@(defparameter *bank-index* (make-hash-table :test 'equal))
(defparameter *bank-whole* (make-hash-table :test 'equal))
(defparameter *memory-list* '("fragments" "shared" "kernels" "closed" "channels" "filters" "lanczos" "clamp8" "expressions" "catalog"))
@@include(pipelines/heldout/mod-fields.md)@@(index-bank)

(defparameter *d-file* (merge-pathnames "D.wasm" *out-dir*))
(defparameter *d* (anon-scan *d-file*))
(defparameter *dm* (stack-wasm:validate-module (stack-wasm:read-wasm *d-file*)))
(defparameter *d-fields* (mod-fields *dm*))
(defparameter *d-fns* (let ((*fields* *d-fields*)) (fields-of 'func)))
(defparameter *dk* (stable-expressions (list *d*)))
(defparameter *known* (loop for k in *dk* when (gethash k *bank-index*) collect k))
@@include(pipelines/heldout/curated.md)@@(list (blind-features *d*) (summarize-keys *dk*) (summarize-keys *known*)
  (summarize-keys (remove-if-not #'curated *known*))
  (loop for f in *d-fns* for i from (sixth *d*) when (gethash (cddr f) *bank-whole*) collect (list i (first (gethash (cddr f) *bank-whole*))))
  (loop for k in *known* repeat 12 collect (list (length (occ k)) (first (gethash k *bank-index*)) (second k))))

@@include(pipelines/heldout/tree-size.md)@@(defparameter *key-id* (make-hash-table :test 'equal))
(loop for k in *dk* for i from 0 do (setf (gethash k *key-id*) i))
@@include(pipelines/heldout/key-selection.md)@@(defparameter *eligible* (key-selection))
@@include(pipelines/heldout/hplan.md)@@(defparameter *possible* (hplan (lambda (k) (gethash k *key-id*))))
(defparameter *allhits* (hplan (lambda (k) (and (gethash k *key-id*) (known-ref k)))))
(defparameter *nontrivial* (hplan (lambda (k) (and (gethash (gethash k *key-id*) *eligible*) (known-ref k)))))
(defparameter *smallhits* (hplan (lambda (k) (and (gethash k *key-id*) (curated k)))))
(list (mapcar #'hp-summary (list *possible* *allhits* *nontrivial* *smallhits*))
 (loop for n in '(2 3 4 5 6 7) collect (list n (count n *known* :key (lambda (k) (operations (second k)))) (count n *dk* :key (lambda (k) (operations (second k))))))
 (loop for name in *memory-list* for ks = (remove-if-not (lambda (k) (find name (gethash k *bank-index*) :test #'equal :key #'first)) *dk*) when ks collect (list name (summarize-keys ks))))

@@include(pipelines/heldout/write-d.md)@@(list (hp-summary *smallhits*) (write-d *dk*) (write-d-probes))

;; After reveal

(defparameter *real-fields* (mod-fields (stack-wasm:validate-module (stack-wasm:read-wasm (merge-pathnames "original.wasm" *out-dir*)))))

(let ((*fields* *real-fields*)) (assert (equal *d-fns* (fields-of 'func))))

@@include(pipelines/heldout/link-bank.md)@@(link-bank "curated" *smallhits*)
(link-bank "medium" *nontrivial*)

(list (hp-summary *allhits*) (link-bank "full" *allhits*) (link-bank "coverage" *allhits* t) (link-bank "medium-coverage" *nontrivial* t) (link-bank "curated-coverage" *smallhits* t))
```
