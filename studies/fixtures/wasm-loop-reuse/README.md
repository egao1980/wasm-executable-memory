# Wasm procedure retrieval and replacement

[Run the pixel conversion and alpha collision offline](demo.html) · [Русский](README.ru.md) · [Summary CSV](summary.csv) · [Individual decisions](decisions.csv)

**The strongest signal was the change in memory.** Learned WAT helped most when only two probes were shared. After eight shared probes, comparing exact effect fingerprints worked just as well as embedding them. The most useful next query checked *which positions* the procedure reads.

## Headline comparison

All 960 directed Clang ↔ Zig searches changed the target body bytes. The query procedure was absent from the candidate build in the separate rewrite test below. The table here uses recompilations of the same source.

| Search method | Top 1 | Top 5 | Successful replacements | Wrong replacements | Declined |
|---|---:|---:|---:|---:|---:|
| Hex body embedding | 2.1% | 9.5% | 91 | 1 | 868 |
| WAT token counts | 3.2% | 15.7% | 149 | 4 | 807 |
| Normalized WAT embedding | 21.1% | 45.3% | 426 | 13 | 521 |
| Return-only embedding, eight probes | 28.3% | 38.3% | 352 | 16 | 592 |
| Effects, different probe sets | 28.3% | 60.0% | 560 | 16 | 384 |
| Different probes + WAT, summed cosine | 40.6% | 73.1% | 686 | 16 | 258 |
| Two shared effects, exact or learned | 56.7% | 85.0% | 800 | 16 | 144 |
| Two exact + WAT token counts | 60.4% | 87.1% | 821 | 15 | 124 |
| Two exact + WAT embedding | **78.1%** | **94.9%** | **895** | 16 | 49 |
| Eight shared effects, exact or learned | **98.3%** | **100%** | **944** | 16 | 0 |
| Eight exact + WAT embedding | 98.3% | 100% | 944 | 16 | 0 |

Top 1 and 5 are expected correct-ID recall under uniform tie breaking. Actual selection uses a deterministic shuffle per build pair and stable ranking, then tests up to five candidates on eight separate screening inputs. It accepts the first passing candidate. A replacement counts as successful only after all 128 additional V8 cases pass. A wrong replacement passed screening and failed at least one held-out case. There is no second choice after a held-out failure. Differences between top-5 recall and successful reuse reflect ties and early false accepts.

### Two harder checks

* **Alternative source.** Remove all 24 original library procedures from the candidate set. Add 24 separately written equivalents beside 36 controls. In 384 Clang ↔ Zig searches, WAT alone recognized 5.5% first and supplied 102 passing replacements. Two probes plus WAT supplied 356. Eight effect probes supplied 368, with 16 wrong. Across all 720 directed rewrite searches the eight-probe method supplied 690 correct and 30 wrong. WAT as a tie breaker gave 687 correct and 33 wrong. More signals did not always help.
* **No correct donor.** Remove the matching procedure without offering its alternative. Eight shared effects caused 32 false substitutions in 960 Clang ↔ Zig searches and 60 in 1,800 searches over all pairs. Every false swap in this run involved the same pair of WebP checks. There were no other matching procedures under the held-out tests.

### What the collision revealed

HasAlpha8b checks consecutive bytes. HasAlpha32b checks every fourth byte. With all bytes 255 both report opaque. Most mixed inputs make both report transparency. The eight retrieval probes and eight screening probes failed to distinguish these routines.

I added one diagnostic input after noticing the ambiguity. At length eight, every fourth byte is 255 and the other bytes are zero. The byte scanner returns 1 and the strided scanner returns 0. Adding this input to screening, while retaining the original eight-probe ranking, raised correct reuse to 960/960 in the cross-compiler paired test and 384/384 for the alternative implementations. All 960 missing-donor queries were declined. These are **post-hoc** results on this specific corpus. The ordinary eight-probe scores above are the baseline for future tests. The interface displays the diagnostic screening pass separately.

## Corpus and procedure extraction

* Each of six modules contains 84 routines. Every one of the 504 compiled entries contains a loop and conditional branch. There are 60 target contracts and 24 alternative implementations.
* 15 kernels came from FFmpeg n7.0.2, six from WebP 1.4.0, and three from Redis 7.2.5. We extracted loop bodies with CL, bound their parameters to a common ABI and added a length-controlled loop around Redis's word reversals. WebP row kernels use one row. These are modified, isolated kernels. The other 36 targets are authored controls for text, run-length coding, histograms, scans, sorting, filtering, threshold and similar operations. The alternatives were written for this experiment, including reverse traversal and different bit manipulations. They are not independent upstream discoveries.
* See `manifest.csv`, `corpus.lisp`, `build/loops.c`, `controls.txt`, `alternatives.txt`, `sources.txt` and `notices/` for exact provenance, adaptations and original notices. The source paths are FFmpeg libswscale/rgb2rgb.c and rgb2rgb_template.c, WebP src/dsp/alpha_processing.c and Redis src/endianconv.c. Source archives use https://codeload.github.com/OWNER/REPOSITORY/tar.gz/refs/tags/TAG with the owner, repository, tag, byte count and SHA-256 in sources.txt.
* Apple Clang 21 at O0 and O2, Clang 22.1.8 at Oz and O2, and Zig 0.17.1 translate-c with the non-LLVM Wasm backend at ReleaseFast and ReleaseSmall. The Zig comparison changes translation and backend together. The Clang builds use -ffreestanding, -fwrapv, -fno-strict-aliasing and -fno-builtin. All six passed wasm-tools validation. There are 30 directed pairs. 1,744/1,800 same-source queries changed body bytes. Repeated builds of these functions are correlated observations.
* The unsigned byte buffers are separate, 8-byte aligned and at least 512 bytes long. All calls use i32 source, destination and count parameters, with count in 0–64 and a single i32 return. Length units are procedure-specific. This controlled experiment supplies a common ABI. It does not infer adapters, aliased-pointer contracts, arbitrary globals or host calls.

## How a replacement was executed

1. asdf-wasm 0.1.0 supplies the binaries. wasm-protocol reads and validates them without names or comments. WABT wasm-objdump provides exact byte-body boundaries. IDs match the manifest for scoring. They are excluded from all model inputs.
2. The CL extractor follows direct calls and relocates helper references. It builds a freestanding two-page Wasm program containing the selected function, its needed helpers, a stack pointer and a caller which returns the scalar result and reads a destination byte. Eight entries needed two helpers each. The donor program has no imports and does not dispatch to the original library. The benchmark substitutes a donor in this common caller. It does not patch a live FFmpeg, WebP or Redis application.
3. wasm-backend-lisp compares every transplant with the original on the CL probes. The fingerprint records the integer return plus destination-relative changed runs and final bytes. It observes effects, not a traced read set or transient writes. The first two inputs are uniform zeros and 255s. Eight-probe retrieval adds mixed, text, edge, run and pseudo-random data. Different-probe retrieval uses a separate eight-case block. Screening uses eight more inputs. Input 25 is the post-hoc check.
4. llm-protocol-openai used Unsloth's Qwen3-Embedding-0.6B-GGUF. The 936 unique static strings and 161 behavioral strings share cached 1,024-dimensional vectors. The text model receives lowercase spaced hex, normalized flat WAT, or ordered observations. Normalization removes type indices, names, comments and numeric call targets and collapses whitespace. It preserves locals, instructions and constants. rag-protocol computes exhaustive cosine similarity. The combined methods order exact fingerprint matches first, then use WAT cosine within both groups. The different-probe fusion adds the two cosine scores equally. No model training took place.
5. Node/V8 independently tested 504 extracted programs on 128 varied inputs each. Then it executed the 2,631 distinct substitutions proposed by the screening passes across all methods, totaling 336,768 further comparisons. Of those distinct substitutions 111 failed, all across the two alpha checks. This is a deduplicated diagnostic count, not a per-search error rate. V8 compares returns, caller readback, the entire 512-byte destination and the untouched application-memory guards. The private stack is separate from the first page in extracted callers. Original Clang modules use the last KiB of that page for stack scratch, excluded only from comparing their raw stack contents. Inputs vary alignment-preserving addresses, sizes, initial destination bytes and data patterns.
6. `retrieval.csv` is written before the V8 holdout. `swaps.csv` records actual candidate checks and the first failing case. `decisions.csv` joins them, with −1 for abstentions. `summary.csv` counts searches. In absent trials there is no valid recall metric, and the CSV records zero placeholders for R1/R5. Suffixes 8 and 9 refer to the verifier. The exact9 and refined ranking rows also use the diagnostic input to retrieve. The two settings are independent.

These results support a deterministic exact index with optional WAT ranking, followed by active testing of collisions. Finite checks do not establish semantic equivalence, absence of undefined behavior, safety under arbitrary memory layouts, or a performance gain. Scope is small integer loops with a bounded ABI. The run does not establish rates for unknown production applications.

## Replay

Open `demo.html` locally for two live Wasm examples and the EN/RU score explorer. It uses the captured data and embedded Wasm. No server is required.

For the full benchmark, use a fresh copy with SBCL, cl-repo, wasm-objdump and Node available. The lock may require GHCR for first installation. No embedding server is needed to replay the saved vectors.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
```

SBCL 2.6.11 and Node 26.15 reproduced all five result files byte for byte. Optional compiler reproduction uses the same command with `rebuild` appended, Clang, Zig and wasm-tools installed and LLVM_CLANG set to the alternate Clang 22 path. Set SOURCE_ROOT to the directory containing the three expanded source trees to regenerate the C corpus as well. Use a regular directory. The six rebuilt binaries matched the original files byte for byte.

To collect fresh embeddings, work in a separate copy, move `vectors/` aside and append `embed` to the command. Set EMBEDDING_BASE_URL to the authorized /v1 endpoint and ENV_FILE to a local file with UNSLOTH_API_KEY. That mode sends the representations to the selected model endpoint. New model runs can change ranks. The demo contains a frozen copy of the reported results.
