# Finding a Wasm function after recompilation

**Use standardized probes to narrow the search, then rank ambiguous matches with normalized WAT embeddings.** For unchanged bytecode, start with an exact lookup. Keep verification separate from ranking.

The benchmark asks whether a function in one build retrieves the same original source function from 241 candidates in another build. It compares the same candidate sets across all methods. Each of the eight builds queries the other seven. The 13,496 lookups reuse 241 source functions, so these are paired, correlated measurements.

## What changed when the bytes changed?

In 9,716 lookups the correct function body was different in the two builds. This is the primary comparison. The table uses the C signatures only to adapt the probes. It gives equal weight to each lookup.

| Representation or search method | Top 1 | Top 5 | Held-out agreement at rank 1 |
|---|---:|---:|---:|
| Wasm body as hex, learned | 5.23% | 15.12% | 6.83% |
| WAT token counts, cosine | 5.65% | 17.07% | 9.87% |
| Normalized WAT, learned | 28.34% | 50.62% | 33.82% |
| 32 shared behavioral probes, learned | 69.94% | 92.88% | 93.78% |
| Different probe sets, learned | 11.82% | 32.09% | 20.03% |
| Exact 32-probe matches first, then token counts | 71.80% | 94.37% | 94.52% |
| Exact 32-probe matches first, then learned WAT | 74.06% | 95.38% | 95.55% |
| Exact 64-probe matches first, then learned WAT | **76.25%** | **97.31%** | **99.55%** |

Exact 32-probe lookup alone scored **69.94%** top 1 when ties were split and misses counted as zero. The matching score of the learned behavioral representation gives no reason to invoke a model for identical observations. The more useful learned signal was WAT. On the same 32-probe shortlist, learned WAT improved top 1 by 2.26 percentage points over WAT token counts. The 64-probe result also uses twice as many observations.

The 64-probe method gave 72.99% top 1 when each of the 27 libraries counted equally. The three individual learned representations gave 3.70% for hex, 25.75% for WAT and 62.62% for behavior under that weighting. Some libraries contributed only one function. FFmpeg supplied 70.

## Which builds are different?

| Build comparison, both directions | Queries | Hex | WAT | Behavior | 64 probes + WAT |
|---|---:|---:|---:|---:|---:|
| Clang versions at the same optimization level | 1,446 | 80.5% | 80.4% | 70.5% | 81.7% |
| Same Clang, O2 versus Oz | 964 | 79.3% | 79.7% | 70.5% | 80.1% |
| Same Clang, O0 versus O2 or Oz | 1,928 | 4.7% | 23.1% | 70.1% | 75.2% |
| Any Clang versus Zig | 5,784 | 5.3% | 31.8% | 69.8% | 77.0% |
| Zig ReleaseFast versus ReleaseSmall | 482 | 85.5% | 85.5% | 70.1% | 85.5% |
| All build pairs, including mixed Clang versions and levels | 13,496 | 26.5% | 43.2% | 70.1% | 77.7% |

All entries are top-1 source retrieval. Only 1.66% of the matching-level Clang pairs changed bytes. Every Clang versus Zig pair changed bytes. Pooling both obscures how much the hex representation relies on near-identical builds.

## How the data was made

1. The CL collector scanned 41 tagged upstream source archives and found 750 candidate integer functions. Syntax and signature filtering left 243. One failed C-to-Zig translation and a crypto-related file was excluded. The final 241 functions come from 27 upstream projects. See `sources.txt` for GitHub repository, tag, archive size and SHA-256 and `build/index.sexp` for IDs, paths, original names and arity. The codeload URL pattern is `https://codeload.github.com/OWNER/REPO/tar.gz/refs/tags/TAG`.
2. These are isolated one- and two-argument scalar C functions with a freestanding type prelude. Each of the eight modules contains the corpus. The benchmark does not build or execute entire upstream libraries. There are no host imports. The corpus excludes loops and pointer parameters. Recompiling extracted functions can lose context from surrounding macros and build options.
3. Apple Clang 21.0.0 and Homebrew Clang 22.1.8 each used wasm32, freestanding mode, -fwrapv and -O0, -O2 or -Oz, linked with Zig wasm-ld. Both Clang versions use LLVM. Zig 0.17.1 translated the same C and used its non-LLVM Wasm backend with ReleaseFast and ReleaseSmall. This changes the translation path and backend together. All eight binaries passed wasm-tools 1.264.0 validation.
4. `asdf-wasm` 0.1.0 supplied resident module bytes. WABT wasm-objdump 1.0.42 located each body. Its exact bytes, from the local declarations through the final end opcode, became lowercase space-separated hex. The model accepts text. This experiment does not measure a native byte encoder. The binary field omits the type section.
5. `wasm-protocol` 0.18.0 decoded the module with names and comments disabled. The flat WAT keeps parameters, results, locals, instructions and constants. It removes type indices, replaces numeric call targets and collapses whitespace. Function labels, source names and library names never enter the vectors. The token-count control uses alphabetic WAT tokens including instruction names and types, ignoring numeric operands. Raw body bytes can retain numeric call targets.
6. `wasm-backend-lisp` 0.10.0 ran 96 deterministic probes with a 20,000 fuel limit per call. The fingerprint string is the arity followed by 32 ordered return values or TRAP markers. All traps share one marker. The first 32 use fixed boundary values. The second 32 use a deterministic generator. The last 32 are reserved for checking matches. The different-probes control uses the second block for queries against the first block for candidates, so the input distribution changes too. Inputs are implicit in their sequence positions.
7. Unsloth served Qwen3-Embedding-0.6B-GGUF. `llm-protocol-openai` 0.11.1 submitted 1,575 distinct strings in batches of up to 24. Identical strings shared one cached 1,024-dimensional vector, making identical-input comparisons reproducible. No model fine-tuning occurred. A repeat batch of nine samples had cosine 0.9987–1.0000 against cached embeddings. `rag-protocol` 0.1.4 computed exhaustive cosine similarities.

## Reading the scores

Top 1 and top 5 ask whether the correct source ID is within the first k positions. Ties receive expected credit under random ordering. A correct ID in a three-way tie at rank one earns 1/3 top-1 credit. The held-out column is the expected fraction of queries where the top candidate matches the query's arity and **all** final 32 returns or traps. Several source IDs can implement the same behavior. A held-out match can also miss failures on other inputs. It does not prove equivalence, safe substitution or a speedup.

For the combined methods, candidates with exactly matching fingerprints form the first group. WAT cosine orders candidates within each group and supplies the whole ranking when no fingerprint matches. The 64-probe method compares both 32-probe blocks exactly. This is an exploratory in-corpus comparison with a closed candidate set. It does not establish recall on unknown algorithms or rejection of absent functions.

### How much does type information help?

`queries-summary.csv` uses only raw i32 inputs and results visible through Wasm. `abi-summary.csv` uses source signatures (`build/sigs.sexp`) to narrow char, short, fixed-width and Boolean values at the C boundary. The latter requires annotations or independently recovered types. Both experiments use identical raw bodies and WAT. With raw Wasm, top 1 on changed bodies was 69.04% for behavior, 70.11% for 32 probes plus WAT, and 70.54% for 64 probes plus WAT. The corresponding 64-probe held-out score was 90.24%.

Across all pairs, the same source agreed on all 96 probes in 92.53% of raw cases and 99.59% of typed cases. The remaining 56 typed disagreements involved mpv's ta_calc_array_size and SQLite's cidx_isident. The inputs include zero divisors and extreme values outside some functions' expected domains. A source label therefore cannot certify that two executions agree. A second engine, V8 in Node 26.15, reproduced all 370,176 CL calls across the two runs, including 488 traps.

## Replay

Use a fresh copy of this directory, SBCL, cl-repo and WABT's wasm-objdump on PATH. The saved dependency lock may require GHCR on first use. No embedding service or source checkout is needed for replay.

```sh
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
node crosscheck.mjs
```

The second command is the optional independent engine check. On SBCL 2.6.11, the clean run reproduced both query CSVs, both summary CSVs and the audit stream byte for byte. Check the provided hashes with `shasum -a 256 -c SHA256SUMS` in the unpacked directory.

For fresh embeddings, move `vectors/` aside in a separate copy. Set `EMBEDDING_BASE_URL` to your authorized OpenAI-compatible server base ending in /v1 and `ENV_FILE` to a local file with UNSLOTH_API_KEY. Append `embed` to the replay command. This sends the representations to that server. No credentials are included. A different server, model revision, batching policy or numerical implementation can change rankings.

For optional compiler reproduction, unpack the pinned archives under `src/` with their original top-level folders. Set `LLVM_CLANG` to the alternate Clang 22 executable. The `rebuild` argument uses the frozen IDs, checks original names and paths and rebuilds modules with Clang, Zig and wasm-tools. Run this in a separate copy because it replaces inputs. The verified replay uses the supplied binaries. Raw upstream sources are excluded. The original projects retain their licenses.

### Files

* `abi.csv` and `queries.csv` contain the per-query results. Each has 107,968 rows for eight methods. `example_top` is one tied result for inspection. The scores average all ties.
* `abi-summary.csv` and `queries-summary.csv` give percentages by build pair, filter and library. Counts are queries. `same96` compares the true source pair, `heldout_agreement` checks retrieved rank 1 and `fp_coverage` counts queries with at least one exact 32-probe candidate. Filter by method to avoid counting the same queries multiple times.
* `build/` and `typed/` contain binaries, feature records and the audit stream. `vectors/` holds the exact texts and cached embeddings. Method IDs map to hex, wat, behavior, unshared, bow (token counts), gate-bow, gate-wat and fp64-wat.
* The Common Lisp runner uses the public APIs of [asdf-wasm](https://github.com/egao1980/asdf-wasm), [wasm-protocol](https://github.com/egao1980/wasm-protocol), [wasm-backend-lisp](https://github.com/egao1980/wasm-backend-lisp), [llm-protocol-openai](https://github.com/egao1980/llm-protocol-openai) and [rag-protocol](https://github.com/egao1980/rag-protocol).
