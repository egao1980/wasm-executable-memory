# Reusing Wasm procedures with memory and structured control flow

Open **procedures.html** in English or Russian. It includes a per-library comparison, a checkpoint slider and an offline memory experiment running real routines extracted from LZ4, Levenshtein and Brotli.

## What changed

This is a paired replay of the prior 12-library test. The package identities are now known. We reused the original masked Wasm inputs, their order, frozen expression bank and the original 122 primary cases. No library source was used. We also reran the previous 25 targeted cases separately. Each target may use only the starting providers and earlier samples. Provider names identify where the bank first saw a matching computation. They do not establish common source ancestry.

The new analyzer extracts typed instructions with memory access or structured control flow. It retains expression matches outside procedure regions. To separate a better matching model from more training examples, we ran four variants.

| File stem | Providers | Matched instructions | Reached instructions | Reached sites |
|---|---|---:|---:|---:|
| fixed | Previous expression bank | 8,630 | 2,033 | 372 |
| growing | Expressions including earlier samples | 8,906 | 2,150 | 390 |
| seed | Expressions plus procedures from prior libraries | 24,573 | 5,473 | 762 |
| learned | Expressions plus procedures including earlier samples | 25,762 | 5,942 | 804 |

All 12 libraries contain 134,072 instructions together. The growing comparison improves static coverage from 6.64% to 19.22% and distinct instructions reached from 2,150 to 5,942. The latter is 4.43% of the whole corpus. The denominator for this percentage includes paths outside the tests. We did not measure the proportion of all dynamically executed instructions or time saved.

Of the 5,942 reached instructions, 4,044 were in procedure sites and 1,898 in retained expression sites. A procedure may absorb several older expressions. We count the covered range once. All of the 11 targets with primary procedure hits improved relative to growing expressions. The factorial workload reached none of its 145 static procedure sites. This explains why a good static match rate alone is inadequate.

### Learning versus richer extraction

With the procedure model held constant, learning from earlier samples improved matched instructions on ten targets and reached instructions on seven. It added 469 reached instructions (+8.57%). QR generation accounted for 391 of these. For a control with constant target difficulty, p1 through p9 replay the last three libraries against the first one to nine samples. The seed is checkpoint zero. No target in the panel trains the panel. On these same tasks the count of instructions reached rose from 487 to 511, compared with 294 at every step using expressions alone.

### What actually ran

The growing procedure build selected 830 distinct procedures at 1,830 sites. Of those, 278 procedures ran at 460 sites during the main API calls. Stores executed at 274 sites, loads at 249, control flow at 21 and loops at eight. The categories overlap. A site must actually reach the corresponding opcode to count. Only eight of 60 sites containing loops entered one. The 6,305,588 procedure calls were heavily concentrated in QR generation. Many computations look like common runtime machinery. Of the 460 exercised sites, 350 span fewer than ten instructions, and 32 span 16 or more. No complete new algorithm was identified.

- LZ4 function 17 → Snappy function 16. Catalog E.p0, linked at site 165, contains 171 original instructions. For three calls in the primary workload, the probes observed 139 distinct instructions. Its copy loops handle destination alignment, full words and the remaining bytes. The direct tests use separate buffers with padding.
- Levenshtein function 16 → QR function 25. Catalog s01.p268 copies eight-byte chunks and returns the new count and pointers. Catalog s01.p101 handles the remaining bytes. These are ordinary memory operations, independent of either library's public algorithm.
- Brotli function 698 → text comparison function 95. D.p2 scans equal byte prefixes, then returns the difference at the first mismatch, using an initial accumulator of zero in the standalone tests.
- Mandelbrot → sorting. The sorting workload reused indexed loads from s09.p327 and a pair of stores from photon.p205. The original expression-only bank recognized no eligible expressions there.

## Extraction and accounting

The scanner examines folded WAT using the public stack-wasm interface. It considers subtrees and spans of up to four neighboring statements with 6–220 instructions and 1–10 distinct local inputs. The body must contain a load, store, supported bulk operation, if or loop. Normalization renumbers locals by first use while retaining their types, exact opcodes, immediates, offsets, alignments and branch depths. Calls, globals, table operations, outward branches, explicit returns and unsupported control constructs are excluded. A candidate must type-check with no external operand stack and at most one ordinary result. The extracted function additionally returns every written local, including unchanged values on untaken branches. The caller restores locals in reverse order. This preserves branch-local state, pointer increments and aliasing through shared memory.

Longer exact ranges have first priority. They must end at complete instruction boundaries. The first linker pass detected a match stopping before a memory offset. Enforcing the boundary removed nine provisional ranges before testing. No partial overlap with an expression is allowed. Disjoint expressions continue using the old imports. The procedure linker reads the stored executable catalog back from disk and links its procedure bodies as local Wasm functions sharing the target's own linear memory. This is static linking. Each catalog can also be instantiated externally with an env.memory of at least one Wasm page. Inspect the TSV before using any export. Arbitrary pointer arguments and overlapping copies are outside these tests.

A clean build and an independently instrumented build run each workload. Positive hit IDs mark site entry. Negative IDs identify individual operations inside the active procedure. Since the procedure subset excludes other calls, these probes count the exact original positions reached, even when the same routine serves multiple sites. Repeated executions of a loop body count once per instruction position for coverage. Structural else/end delimiters count for static span length only. Wrapper instructions and probe calls earn no credit. Straight-line old expressions count fully after entry, consistent with the previous experiment. Setup and cleanup calls are excluded from primary reach counts. Runtime operations inside API calls still count.

The harness compares all returned test outputs and the full byte length and SHA-256 of each accessible linear memory after the workload for that instance. There were 33 memory instances per primary arm across 12 targets. This does not compare every intermediate memory state, every possible trap or behavior on untested inputs. The 25 follow-up cases in extra.json are excluded from the primary table.

## Reproduction

Use Node.js (tested on 26.15.0) and WABT for the independent disassembly audit. The executable replay requires no npm install or network. Run from the extracted folder.

```sh
shasum -a 256 -c package.sha256
shasum -a 256 -c primary.sha256
node verify.mjs
node verify.mjs --extra
node audit.mjs
node kernel-tests.mjs
```

The final script calls actual catalog exports on a separate linear memory. It checks 8,256 lengths and alignment combinations for E.p0, the same 8,256 for the pair of QR loops and 33,024 comparison cases for D.p2. It checks the full page for unintended writes. The independent audit checked 3,831 distinct per-build provider bindings across clean builds and checkpoints by comparing the disassembled instruction bytes to the corresponding catalog exports. All modules passed wasm-tools validate. The new analyzer transcript was replayed into a separate scratch tree and reproduced all generated catalog and linked Wasm and TSV files byte for byte.

### File guide

- ANALYZER.md contains the complete Common Lisp rebuild transcript and prerequisites.
- measures.csv contains one row per library and arm, including checkpoint builds. In comparison.json, ins measures static coverage, workIns measures reached instruction positions and workSites counts sites reached. totals.json has pooled results and a size breakdown. results.json, results.txt and curve.csv preserve the earlier expression baseline.
- Each numbered directory contains the masked input, original, custom-section-stripped reference, four builds and instrumentation. Each site table records its parent, original provider, callee, token range in flat WAT, instruction count, opcode list, input local IDs and output argument indices. The instrumented callee number is one higher for procedures due to its additional host import. The trace files contain per-site visits and counts.
- bank/ holds the previous expression providers. seed/ contains the prior binaries used for re-indexing. catalogs/ contains 19 memory-importing modules with 12,822 procedure exports in total. The seven prior libraries contribute 1,546 type-accepted candidates that matched in this corpus. The 12 new libraries supply 11,276 additional distinct exported candidates, including unexercised ones. Do not treat every catalog entry as independently tested.
- Mapping of prior names follows the previous experiments. resize and photon are @jsquash/resize and @silvia-odwyer/photon. A, B, C, D and E are JPEG, Zstandard, WebP, Brotli and LZ4. s01–s12 correspond to mapping.json in numeric order. The synthetic clamp example remains part of the expression baseline only.

License notices and provenance are under notices/ and mapping.json. In particular the QR and integer-math packages had registry declarations without standalone notices. Older Zstandard wrapper metadata and upstream H3, WebP and Zstandard notices have the limitations recorded in the prior experiment. The masked, linked, instrumented and catalog binaries are experimental derivatives. Review attribution and licensing before redistribution.
