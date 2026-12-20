# Blind Wasm comparison

Open [the interactive record in English or Russian](blind.html). To see what was recorded before the reveal, read blind-record.md and verify before-reveal.sha256. The hashes provide a consistency check, not an external timestamp. The reveal and license notes are in mapping.json.

## Experimental controls

One independent selector picked three third-party packages and placed anonymous A.wasm, B.wasm and C.wasm in an inbox. The original files and key were separate. No package names or implementation sources entered the expression matcher. After stripping custom sections, the preprocessing step blanked both parts of each import name, dropped exports and starts, and replaced data payloads with empty passive segments. The selector compared the Code section bytes with the original files. Type and instruction information, operation constants and function indices were kept. The original binaries had no source code supplied to the analyzer.

The library-family predictions were my assessment of the extracted features. The matcher did not automatically predict package names or use the guesses for selection. All three family predictions were correct, on one small intentionally selected set. No statistical identification accuracy is implied. These tests apply to the isolated expressions. The erased libraries are unsuitable for full functional testing.

## Run the checks

- `node verify.mjs` checks the frozen record, anonymous input hashes and 222 original expression locations on 8,192 cases each. The site modules replay the extracted expression with its original pattern of local references, shifted past the function arguments. Tests compare each result with an independently rebound shared expression. Repeated cases and aliases are included. Object.is distinguishes signed zeros, ignoring NaN payloads.
- `node discover.mjs` regenerates candidates.tsv from catalog.wasm and catalog.tsv. The distinct-shape pass tries consistent argument permutations. It rejects constant fingerprints and probes matching results using 112 cases followed by 13,652 additional cases, including equal and nearly equal inputs. Of 301 proposed pairs or permutations, 92 survived. Treat these as hypotheses. The 27 automatic exports in shared.wasm came from exact normalized matches, independently of this behavioral pass.
- The Lisp query retains a common shape with at least three operations unless it is nested in a larger shape shared by every module containing that smaller shape. This can retain nested fragments with a broader set of origins. The 27 functions include 6 shared across all three libraries. The other 21 are pairwise. The sites.tsv and catalog.tsv files retain original function indices, local mappings and the exact anonymous module sets.
- Three additional checks use the shift/select inversion f153 versus f155, the redundant select in f44 versus f409 and the distributive left shift in f505 versus f228. These account for 25 location checks. All three use i32 arithmetic. At x = 512, f419 and f420 demonstrably disagree and must remain distinct.
- Source archives, versions, SHA-256 digests and notices are in mapping.json. The anonymized modules are modified copies. The derived catalog, shared and probe modules contain arithmetic subsets of the three inputs, with function and local indices reassigned. The Zstandard package declared MIT but did not ship a standalone wrapper license. The Zstandard and WebP codec notices were retrieved by the selector from upstream and may postdate the builds.

## Reproduce the static pass

Start from the anonymous inbox in a scratch copy of this directory. Use CL-USER with wasm-protocol 0.18.0, wasm-backend-lisp 0.10.0 and logic-backend-datalog 0.8.0. Running the blocks writes generated artifacts. Re-run the Node scripts above in discovery, then verification order. A replay matched the pre-reveal digests.

```lisp

(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")

(defvar *fields* nil)
@@include(pipelines/resize/fields-of.md)@@(defparameter *out-dir* #p"./")
@@include(pipelines/blind/emit-module.md)@@(defparameter *inbox* #p"inbox/")
@@include(pipelines/blind/anon-scan.md)@@(defparameter *samples* (mapcar #'anon-scan (sort (directory (merge-pathnames "*.wasm" *inbox*)) #'string< :key #'pathname-name)))
(defparameter *blind-keys* (stable-expressions *samples*))
(defparameter *matches* (nontrivial-shared *blind-keys* *samples*))
(list (mapcar #'blind-features *samples*) (length *blind-keys*) (mapcar #'length *matches*)
 (loop for k in (second *matches*) repeat 12 collect (list (origins k *samples*) k)))
(defparameter *blind-types* (mapcar #'infer-key *blind-keys*))
(list (count nil *blind-types*) (blind-write *samples* *blind-keys* *blind-types* (second *matches*)))
@@include(pipelines/blind/raw-site.md)@@(mapcar #'emit-probes *samples*)
```

## Selector preprocessing

After `wasm-tools strip --all`, the selector passed each input through the following function before assigning the inbox files. The analysis above reads only the resulting files. The sanitizer is specific to these samples.

```lisp
@@include(pipelines/blind/blind-copy.md)@@```
