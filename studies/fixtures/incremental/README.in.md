# Incremental executable memory · E

Open **incremental.html** in a browser for the bilingual comparison. The live example runs the original LZ4 library and two instrumented variants entirely offline. The threshold changes both the recorded comparison and the live builds. The live input is independent of the recorded workload.

## Finding

Adding Brotli to a frozen collection increased the share of all LZ4 instructions covered by matched expressions from 4.15% to 4.77%. This amounts to 71 additional instructions, a 15.04% relative increase in covered code. Within the narrowly eligible subset, coverage went from 66.20% to 76.16%. Most of the library remains outside the matching model.

The selector chose a different compression algorithm. Analysis used no reference source, glue code or package identity. The incremental result is evidence for one sample. The experiment cannot determine how much transfers to other domains, distinguish common runtime origin from convergent implementation or prove program equivalence.

## Repeat the tests

From the extracted directory, run the following with Node.js (tested with 26.15.0). No npm packages are required. The optional last step uses Python 3 and a native liblz4 shared library. Set LZ4_LIB to its path if required.

```sh
node match.mjs
node verify.mjs
python3 native.py
```

- match.mjs checks both bank manifests, the locked protocol and the blind evidence. It executes 4,096 deterministic probes per matched occurrence against the corresponding old export and normalized expression, including edge values. All 516,096 occurrence comparisons passed, including 73,728 newly covered by Brotli. It reports raw and nonoverlapping counts.
- verify.mjs checks the original, masked binary and Code section hashes, verifies each build against the frozen plan and checks its imports. The two base builds never import Brotli. It replays fixtures.bin on the original and all four builds with and without instrumentation. It regenerates evidence.json and encoded.bin. The instrumented versions call test.hit immediately before the selected helper. These are call counts, not time measurements.
- native.py independently verifies the reference blocks and cross-decodes the emitted Wasm data with liblz4. Both directions use a four-byte little-endian length followed by the raw block. The optional command `python3 native.py --generate` regenerates fixtures.bin. Python and native library versions can affect generated reference bytes. The supplied workload is fixed and sufficient for Node-only replay. It includes four data patterns across 30 lengths from zero to 262,145 bytes.
- matching.txt and results.txt are the captured outputs. Validate the shipped checksums with `shasum -a 256 -c package.sha256` before regeneration. All modules passed wasm-tools validate. A separate scratch replay reproduced the generated binaries, TSVs, evidence and outputs byte for byte.

## What changed in memory

The ten baseline modules in bank/ are byte-identical to the previous test. before.sha256 retains the historical heldout/ prefix, which match.mjs removes on lookup. The only addition to after.sha256 is the previous Brotli test's shapes.wasm and shapes.tsv pair, copied as bank/brotli.wasm and bank/brotli.tsv. This stores executable Wasm and its metadata. Appending the 1,263 exports enlarged the deduplicated expression index from 6,243 to 7,200. All 306 duplicate forms retain their earlier preferred export. The recovered E expressions live separately in shapes.wasm. They are excluded from both memory versions.

## Blind analysis

The selector withheld the original until design.md, bank manifests, blind.tsv, before-reveal.md and probe results were fixed. E.wasm has anonymous imports, empty data payloads, no exports or custom sections and an unmodified Code section. The masked binary has 101 defined functions, one imported function and 11,376 disassembled instructions, including end markers and excluding local declarations. The original has the same code. See mapping.json, freeze.sha256 and blind.sha256. The checksum files are local records of the experiment.

The scanner folds WAT, enumerates pure expressions using one to three distinct local variables, renumbers locals by first use and matches types, constants, operation structure and argument order exactly. The boundaries exclude memory accesses, calls, branches, assignments, integer division or remainder and trapping conversions. Constants and local reads contribute instructions but do not count as operations. Expression matches may be nested. The selected replacements use only the outermost known expression in each tree. Most coverage here is small scalar arithmetic. Datalog selects the stricter three-operation subset. Binary-only analysis cannot establish the compiler's inlining history.

| Measure | Base | With Brotli | Base 3+ | With Brotli 3+ |
|---|---:|---:|---:|---:|
| Matched forms | 63 | 73 | 16 | 20 |
| Occurrences including nested | 108 | 126 | 27 | 34 |
| Selected sites | 82 | 92 | 18 | 25 |
| Functions touched | 25 | 27 | 10 | 14 |
| Imported helpers | 48 | 53 | 11 | 15 |
| Original instructions in selected sites | 472 | 543 | 151 | 207 |
| Sites reached in tests | 15 | 19 | 0 | 3 |
| Helpers called in tests | 13 | 15 | 0 | 2 |
| Bytes excluding external modules | 26,053 | 26,089 | 25,419 | 25,434 |

There are 95 distinct eligible forms, 168 occurrences and 118 outermost eligible sites covering 713 instructions in 30 functions. Both comparison thresholds in the report use these same 713 instructions as a reference. An independent search for identical leaf bodies found functions 61 and 100 in the old bank and additionally 65 and 77 after Brotli. These whole bodies overlap the expression analysis and receive no additional coverage credit.

## What ran

The broad expanded plan selects seven different Brotli exports at 12 sites. The 12 sites represent 81 instructions. They replace two previously selected sites totaling ten instructions plus uncovered computations. This accounts for the net gain of ten sites and 71 instructions. Three Brotli helpers ran at five sites, displacing one active old helper.

| Brotli export | Calculation on i32 | Host | Compression | Decompression |
|---|---|---:|---:|---:|
| f743 | x + (y >>> 5) | 0 | 22,306 | 0 |
| f156 | (x + a − 1) & (−a) | 1,168 | 1,927 | 848 |
| f258 | x + y + z − 8 | 0 | 5 | 0 |

Calls to f743 occurred inside functions 3 and 4 reached from compression. This is a two-operation arithmetic idiom. The alignment expression f156 replaces the entire calculation in function 65, where the baseline used expressions.f526 for the inner sum. The remaining four new helpers including lowest-set-bit f972 were never exercised in the workload. The host column counts setup and release outside compress and decompress. Internal allocation can also occur during either codec call. The stricter plan excludes f743 and still exercises f156 and f258.

Each variant produced the same bytes as the original for 120 compression cases and decoded 120 original streams plus 120 native streams. Native liblz4 1.11.1 also decoded the 120 Wasm outputs. The 25,404-byte original grew in every build. The additional Brotli module is 30,039 bytes if shipped separately in full. This test provides no evidence for faster execution, smaller distribution size, correctness on malformed input or recovery of an entire compression algorithm.

## Files and provenance

The blind input is E.wasm. The selector revealed lz4-wasm 0.9.2, package/lz4_wasm_bg.wasm, distributed here as original.wasm. Its notices are E-LICENSE_MIT and E-LICENSE_APACHE. The modified builds base, plus, base3 and plus3 use the original interface and data. Suffix -hits adds coverage instrumentation. The corresponding TSVs record site, parent function, shape, module, export, operation count and instruction count. Site IDs are local to each build. probes.tsv maps raw occurrences to the original function and input locals, and shapes.tsv contains normalized WAT.

The bank draws from @jsquash/resize 2.1.1, @silvia-odwyer/photon 0.3.3, @jsquash/jpeg 1.6.0, @bokuweb/zstd-wasm 0.0.28, webp-wasm 1.0.6, the synthetic clamp8 example and brotli-wasm 3.0.1. See notices/previous-inputs.json, notices/mapping.json for Brotli, and the accompanying notices. The Zstandard wrapper declared MIT without a separate wrapper license in its archive. The upstream Zstandard and WebP notices may postdate those builds. Review the notices before redistribution.

## Analyzer replay

The following forms reproduce this experiment in CL-USER with SBCL 2.6.11, wasm-backend-lisp 0.10.0 and logic-backend-datalog 0.8.0. Evaluate sequentially, with *out-dir* set to a fresh absolute directory pathname ending in a slash containing a copy of bank/ and E.wasm. Provide original.wasm only at the reveal boundary. The inherited D variable names hold the current target E. The relinker is specific to these module layouts. It adjusts calls, function exports and table entries, then verifies the replacement count for each parent. Run the JS checks with copies of the manifests, recorded observations, scripts, fixtures and mapping after generation.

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


(defparameter *baseline-list* (copy-list *memory-list*))
(defparameter *expanded-list* (append *baseline-list* (list "brotli")))
(defparameter *old-index* *bank-index*)
(defparameter *old-whole* *bank-whole*)
(defparameter *new-index* (make-hash-table :test 'equal))
(defparameter *new-whole* (make-hash-table :test 'equal))
(let ((*memory-list* *expanded-list*) (*bank-index* *new-index*) (*bank-whole* *new-whole*))
 (index-bank))
(assert (loop for k being the hash-keys of *old-index* always (equal (first (gethash k *old-index*)) (first (gethash k *new-index*)))))
(list (hash-table-count *old-index*) (hash-table-count *new-index*) (hash-table-count *old-whole*) (hash-table-count *new-whole*))

(defparameter *d-file* (merge-pathnames "E.wasm" *out-dir*))
(defparameter *d* (anon-scan *d-file*))
(defparameter *dm* (stack-wasm:validate-module (stack-wasm:read-wasm *d-file*)))
(defparameter *d-fields* (mod-fields *dm*))
(defparameter *d-fns* (let ((*fields* *d-fields*)) (fields-of 'func)))
(defparameter *dk* (stable-expressions (list *d*)))
(defparameter *known* (loop for k in *dk* when (gethash k *bank-index*) collect k))
@@include(pipelines/incremental/curated.md)@@(defparameter *key-id* (make-hash-table :test 'equal))
(loop for k in *dk* for i from 0 do (setf (gethash k *key-id*) i))
@@include(pipelines/incremental/key-selection.md)@@(defparameter *possible* (hplan (lambda (k) (gethash k *key-id*))))

@@include(pipelines/incremental/write-d.md)@@(defparameter *base-keys* *known*)
(defparameter *plus-keys* (loop for k in *dk* when (gethash k *new-index*) collect k))
(defparameter *new-keys* (remove-if (lambda (k) (gethash k *old-index*)) *plus-keys*))
@@include(pipelines/incremental/e-plan.md)@@(defparameter *plans* (append (e-plan *old-index* *base-keys*) (e-plan *new-index* *plus-keys*)))
(defparameter *labels* '("base" "base3" "plus" "plus3"))
@@include(pipelines/incremental/e-whole.md)@@(with-open-file (s (merge-pathnames "blind.tsv" *out-dir*) :direction :output :if-exists :supersede)
  (format s "build~cparent~cshape~csource~cname~cops~cinstructions~%" #\Tab #\Tab #\Tab #\Tab #\Tab #\Tab)
  (loop for label in *labels* for plan in *plans* do
   (loop for (host k vars node ref) in plan do
    (format s "~a~c~d~c~d~c~a~c~a~c~d~c~d~%" label #\Tab host #\Tab (gethash k *key-id*) #\Tab (first ref) #\Tab (second ref) #\Tab (operations node) #\Tab (tree-size node)))))
(let ((*bank-index* *new-index*) (*known* *plus-keys*)) (write-d *dk*) (write-d-probes))
(list (blind-features *d*) (mapcar #'summarize-keys (list *dk* *base-keys* *plus-keys* *new-keys*))
      (mapcar #'hp-summary (cons *possible* *plans*))
      (e-whole *old-whole*) (e-whole *new-whole*))

;; After reveal only

(defparameter *real-fields* (mod-fields (stack-wasm:validate-module (stack-wasm:read-wasm (merge-pathnames "original.wasm" *out-dir*)))))

(let ((*fields* *real-fields*)) (assert (equal *d-fns* (fields-of 'func))))

@@include(pipelines/incremental/link-bank.md)@@(loop for label in *labels* for plan in *plans* for idx in (list *old-index* *old-index* *new-index* *new-index*) collect
 (let ((*bank-index* idx)) (list (link-bank label plan) (link-bank (concatenate 'string label "-hits") plan t))))
```
