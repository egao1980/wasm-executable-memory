# How much of a Wasm ABI can we learn?

[Live Wasm experiment](demo.html) · [Русский](README.ru.md) · [Results](summary.csv) · [Learned productions](grammar.csv) · [Individual searches](loose.csv) · [Execution checks](swaps.csv)

**Transfer recovered 58 additional replacements out of 960 Clang ↔ Zig searches.** The most difficult part was finding 16-bit addresses in memory. A 16-bit address fits entirely within a two-page Wasm memory, so a bad guess may still be readable. Of the 58 recoveries, 48 came from this family.

## Main test with explicit pointer checks removed

| Method / Метод | Top 1 / 960 | Passed / 960 | Failed | Declined | Exact / 960 | Rewrites / 384 | False accepts / 960 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Previous 56 / Прежние 56 |16|0|16|944|0|0|0|
| One level / Без вложения |746|746|0|214|668|314|0|
| Recursive, fixed / Вложение, 8 проб |892|892|16|52|790|368|26|
| Recursive, active / Активные пробы |902|902|6|52|794|378|26|
| + sibling probes / Перенос проб |902|902|0|58|794|378|0|
| + learned grammar / Перенос грамматики |960|960|0|0|834|384|0|

Top 1 counts the right donor before the separate screen. Passed and Failed count accepted same-source replacements that passed every held-out case or failed at least one. Declined means no adapter was selected. Exact counts the correct donor with every field, offset, width and multiplier equal to the evaluator's plan. Rewrites count successful independently authored equivalents. The last column measures erroneous acceptance in a separate trial with the right donor and its alternative removed. One-level and legacy searches also get sibling probe transfer. One-level excludes plans with a second dereference.

| Layout / Структура | Local / Локально | Grammar / Грамматика | Exact / Точно |
|---|---:|---:|---:|
| Scaled scalars / Скалярные параметры |160|160|160|
| One record / Одна структура |158|160|130|
| Record + scalar / Структура и параметр |160|160|150|
| Nested pointers / Вложенные указатели |156|160|130|
| Inline return / Результат в структуре |156|160|132|
| 16-bit fields / 16-битные поля |112|160|132|

Each row has 160 trials. Local means recursive discovery with sibling probe transfer. The final column measures exact layout recovery after grammar transfer. In the 126 non-exact results, 66 omitted the destination, 42 omitted the source and 18 placed the destination elsewhere. All passed the 192 tests. They remain behavioral candidates for a bounded contract. A system requiring full layout recovery would need further evidence. Exactness is measured after the fact using an answer key unavailable in deployment.

## What was learned

```
anonymous Wasm call → perturb one field → infer a path to a value
          ↓                                      ↓
  observe return and edits             partial record layout
                                                 ↓
   other five builds → typed field rules → propose missing fields
                                                 ↓
       query probes → select donor and plan → emit Wasm → V8 replay
```

* **Inputs.** The same 84 compiled kernels per build, including 24 adapted FFmpeg, WebP and Redis routines, 36 controls and 24 rewrites. Apple Clang O0/O2, Clang 22 Oz/O2 and Zig translate-c ReleaseFast/ReleaseSmall with its non-LLVM backend give 30 ordered pairs, 16 crossing Clang and Zig. The 504 generated layouts contain 465 distinct plans. Each kernel rotates through all six conventions. The generator renames entry points and extracts their real direct-call closures from the binaries. See [manifest](manifest.csv), [source provenance](sources.txt), [C corpus](build/loops.c), notices and [previous run](previous.csv). The learning and ranking code uses no source, names as features, wrapper instructions or key. The harness uses the key to construct trial pools and score outputs in the same process.
* **Given primitives.** A canonical source, destination and count, count 0–64, separate buffers, a fixed i32 signature alphabet, little-endian 16/32-bit fields, at most two dereferences and a 48-byte search window per record. The generator places fields at irregular offsets, sometimes unaligned. All counts use integer division by an unknown factor from 5, 6, 7, 9, 10, 11, 13, 14. Every donor traps on a decoded count over 64. This is important evidence. The learner searches for the first rejected count and tests whether the boundary is an integer multiple of 65. It assumes a linear scale. The guarded control also rejects addresses above 60,000. The main test drops that check.
* **Local discovery.** [infer.lisp](toolkit/pipelines/grammar/infer.lisp) tests scalar arguments and perturbs memory bytes. Consecutive trap positions identify candidate word boundaries and nested pointers. A second pass with a nonzero count compares returns and memory changes. The learner detects written result bytes and proposes both buffer orientations. The guarded control included the full target among the two local proposals for all 504 donors. Without pointer checks this fell to 419. Local discovery used 90,048 calls across both variants. See [inference traces](induced.csv).
* **Grammar.** [grammar.lisp](toolkit/pipelines/grammar/grammar.lisp) groups complete local observations by arity, width and depth of the count, and return mode. For each buffer it learns how much of the count path to keep and what path suffix and width to append. It recombines these observations into non-overlapping missing fields. Each build is excluded in turn from rule learning. Only the other five unchecked builds contribute. There are 554 fold-specific production rows and 3,102 extra proposals across 83 incomplete donors. The held-out build still receives its own local probes. These are familiar algorithm families and generator conventions, so this tests generalization to new placements within a known setting. No unrestricted ABI language was inferred.
* **Selection.** The previous 56 adapters were filtered by export signature, leaving only three-i32 alternatives for scalar calls. Exact result bits and changed bytes narrow the pool. Starting from eight inputs, up to three additional probes minimize remaining collisions. Sibling probes reuse distinguishing inputs from other query exports. Up to five candidates face eight separate screen inputs. No embeddings are required. [search.lisp](toolkit/pipelines/grammar/search.lisp) implements selection. [emit.lisp](toolkit/pipelines/grammar/emit.lisp) writes a Wasm adapter that constructs records, calls the donor, reads any inline result and restores scratch bytes. The returned pair contains the scalar and first destination byte.
* **Independent validation.** [verify.mjs](verify.mjs) links actual Wasm adapters and donors in Node/V8. It compares returns, destination, guards and restored stack pointer against the original compiler module. There are 128 old and 64 additional fixtures with varying addresses, lengths and memory. The reference stack region is excluded. Across the two variants and six methods, 51,840 decisions led to 5,280 distinct substitutions and 1,013,760 held-out comparisons, plus 1,008 positive controls. Scores across correlated builds are descriptive, not independent probabilities.

## A concrete recovery

The [digit filter](adapters/6-n2_0_26-x2_0_34-y2_0_1.wat) initially revealed only a two-byte count at +26 and a factor of six. The other five builds proposed 15 possible offsets. Excluding overlapping fields left 140 ordered placements. The selected adapter writes the source address at +34, destination at +1 and six times the count at +26. The [demo](demo.html) replays a one-input search with the original Zig query and extracted Apple Clang donor, then runs the actual emitted adapter. The full benchmark uses multiple probes.

Across all 30 build pairs the final unchecked run passed 1,800/1,800 same-source and 720/720 rewrite trials and rejected 1,800/1,800 absent donors. Exact plans matched in 1,565 and 605 positive trials respectively. With pointer checks, local discovery and sibling probes alone reached all three ceilings. The experiment tests synthetic conventions on real compiled bodies. Results do not establish equivalence for arbitrary inputs, untrusted modules, aliasing, unknown limits, unseen encoding families or native applications.

## Replay

From a fresh copy with cl-repo, SBCL and Node. First installation may need registry access. asdf-wasm supplies the six original binaries. A fresh CLI run reproduced eight CSV outputs and every donor, oracle and adapter byte for byte. The interactive page and previous comparison are frozen.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
shasum -a 256 -c SHA256SUMS
```
