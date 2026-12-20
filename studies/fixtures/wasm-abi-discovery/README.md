# Learning Wasm probes and calling conventions

[Live Wasm demo](demo.html) · [Русский](README.ru.md) · [Results](summary.csv) · [Discovered inputs](learned.csv) · [Decisions](decisions.csv) · [Execution checks](swaps.csv)

**One learned input made abstention possible.** Two WebP loops returned the same values on all eight initial inputs. Every build independently selected probe 27 from a generic mutation pool. Set the input to FF, count to seven and byte at offset 1 to 00. HasAlpha8b returns 1 and HasAlpha32b returns 0. The learned probe is useful even when only the wrong donor is available.

## Clang ↔ Zig

| Method / Метод | Top 1 / 960 | Passed / 960 | Wrong / 960 | Rewrites / 384 | False accepts / 960 |
|---|---:|---:|---:|---:|---:|
| Native / Без адаптера |162|160|12|64|10|
| 2 fixed / 2 пробы |523|728|22|317|30|
| 2 + active / 2 + поиск |956|960|0|384|32|
| 8 fixed / 8 проб |944|942|18|366|32|
| 8 + active / 8 + поиск |960|960|0|384|32|
| Active + audit / Поиск и проверка |960|960|0|384|0|
| Probe transfer / Перенос пробы |960|960|0|384|0|

Top 1 counts the correct first donor before screening. Passed counts actual same-source replacements passing every held-out case. Wrong counts selected same-source swaps failing at least one. Unselected searches are abstentions. Rewrites count passing independently authored alternatives. The last column counts accepted swaps in a separate test with the matching donor and alternatives removed. The native method only tries the canonical call. All other rows infer adapters.

With eight fixed probes, the right donor ranked first 944 times, but only 942 replacements worked. Two additional failures came from selecting the wrong calling convention. Active search added 72 logical query probes across 960 trials, averaging 0.075 beyond eight. Two starting probes plus 720 additional probes averaged 2.75 for retrieval, before the separate eight-input screen. The screen can recover a lower-ranked match. Eight active searches still had multiple hypotheses before screening.

The [prior experiment](previous.csv) used one shared ABI. Eight shared effect probes gave 944, 368 and 32 for passed, rewrites and false accepts. The earlier manually tailored ninth probe already resolved that collision. This run automatically selected the witness. We use exact effects, which previously matched learned effect retrieval on the eight shared inputs. No new embeddings or WAT similarity enter the search. [Pilot](pilot.csv) used only ×4 scaling and single-byte mutations. It reached 944 fixed and 960 active passes, with 924 sparse passes. The main run varies scales and widens the input pool together.

## How discovery works

```
              query module ──► sibling collisions ──► learned probe
                    │                                      │
 opaque donors ──► ABI hypotheses ──► compare effects ◄─────┘
                                          │
                        split candidates with new probes
                                          │
                              8 independent screen inputs
                                    │               │
                              abstain          emit adapter
                                                    │
                                      V8 × 192 held-out cases
```

1. **Corpus.** Six frozen builds of 84 procedures each. The first 24 come from adapted FFmpeg, WebP and Redis routines, followed by 36 controls and 24 rewrites. See [manifest](manifest.csv), [provenance](sources.txt), [C corpus](build/loops.c) and notices. Apple Clang O0/O2, Clang 22 Oz/O2 and Zig translate-c ReleaseFast/ReleaseSmall with the non-LLVM backend give 30 directed build pairs. The 16 Clang ↔ Zig pairs change both translation and backend. Each paired search has 60 candidates, each rewrite search has 36 controls plus 24 rewrites and each missing-donor search has 59 controls or unrelated procedures. Observations repeat the same procedures.
2. **Challenge.** asdf-wasm loads the unmodified compiler outputs. Common Lisp extracts direct call closures and places anonymous Wasm entry points in front of them. The generator shuffles labels and rotates six synthetic conventions across the builds. Only the harness constructs the pools and scores with key.csv. The solver uses types, calls and resulting memory, without source, names, IDs as features or wrapper inspection. This separation is by code path within one process.
3. **Grammar.** Query ABI is (x,y,n) → i32 for source, destination and count. Infer from 30 three-i32 layouts (six argument permutations with n, x+n, 2n, 4n or 8n), 24 permutations with an i32 result pointer and two orders packing the pointers into i64 followed by n. The generator traps decoded counts above 64. This helps reject invalid calls. The 56 WAT and binary adapters import only the donor function and memory. They return the scalar and destination byte, restoring the reserved scratch cell at 6144 for indirect returns.
4. **Search.** Match the unsigned result bits and destination-relative byte edits. Reject traps and visible guard changes. Rank exact survivors by deterministic shuffled order. For up to three adaptive rounds, score up to 72 alternatives by minimizing the sum of squared output bucket sizes. Break ties in enumeration order. IDs 24–87 flip one byte at offsets 0–31 of the zero and FF seeds. IDs 8–15 add other patterns. No separating input means stop. The first five surviving hypotheses face probes 16–23. The optional audit tests up to eight previously unused single-byte challenges from IDs 24–31, skipping already asked IDs. Transfer instead learns from collisions among the 60 unlabeled query exports before seeing a bank. It needs sibling exports and cannot guarantee rejection for arbitrary unseen functions.
5. **Costs.** Probe counts in summary.csv are logical per-search requests. Simulating candidate outcomes costs extra. The cached run executed 27,218 profiling calls and 47,232 subsequent calls across methods, including sibling discovery. Per-row calls in decisions.csv reflect cache order. The unobserved donor key never determines acceptance.
6. **Execution.** Node/V8 loads every distinct selected donor and generated adapter as separate Wasm modules. The original query is a reference only. Tests compare the i32 result, caller byte, destination, guard bytes and restored stack pointer across the previous 128 fixtures and 64 additional ones, with count 0–64, moved disjoint buffers and varied contents. The reference stack region is excluded. There were 2,633 distinct swaps and 505,536 comparisons across seven methods, plus 504 positive controls checked on 192 inputs each. Columns passed128 and passed192 agree. The transfer method passed 1,800/1,800 paired and 720/720 rewrite trials, recovering the exact hidden layouts, and rejected 1,800/1,800 missing matches.

These are finite tests of extracted calls under bounded, generated ABIs. They give no proof for unknown contracts, aliasing, arbitrary host imports, transient writes, general application patching or speedups. The previous alpha collision was known when designing the mutation family.

## Reproduce

Use a fresh unpacked copy with cl-repo, SBCL and Node. The lock may require registry access on first use. No embedding service or source trees are needed. The clean replay matched the five generated CSVs, all donors and adapters byte for byte. The demo, prior baseline and pilot are frozen snapshots.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
shasum -a 256 -c SHA256SUMS
```
