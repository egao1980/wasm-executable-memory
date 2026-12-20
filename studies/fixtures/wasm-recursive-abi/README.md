# Can reusable ABI rules compose?

[Run the live Wasm demo](demo.html) · [Русский](README.ru.md) · [Scores](summary.csv) · [Rules](grammar.csv) · [Discovery cost](cost.csv) · [Stress tests](stress-results.csv)

**Five new families, 800 Clang ↔ Zig searches.** Replaying complete learned layouts solved none of the 800. Recursing only through previously observed transitions solved 320. Allowing new transitions raised that to 640. Extrapolating field sizes recovered the remaining 160. The original search declined all 252 harder follow-up cases. These limits matter for an executable memory system.

## What was measured

| Search / Поиск | All / 960 | New / 800 | Rewrites / 384 | New rewrites / 320 | Donor calls / Вызовы |
|---|---:|---:|---:|---:|---:|
| Cold / Без обучения |358|198|144|80|726,675|
| Whole / Готовые схемы |160|0|64|0|19,954|
| Edges / Известные переходы |480|320|192|128|82,295|
| Compose / Композиция |800|640|320|256|121,636|
| Extend / Экстраполяция |960|800|384|320|186,039|

The four search columns count executable replacements passing every test. “All” includes one familiar control family. “New” excludes it. Rewrites use separately written equivalents after removing the originals from memory. Top-one recognition, exact layout matches and successful reuse coincided here. Each unsuccessful search abstained. All five methods declined all 960 cross-compiler absent-donor trials. The calls column counts logical donor executions for ABI discovery over **504 donor modules**, excluding calibration, matching and verification. The learned approaches share 2,656 calibration calls. The extended search used about 74% fewer discovery calls than cold search including that calibration. This is a count of calls, not a runtime speedup.

| Wire order / Порядок | Whole | Edges | Compose | Extend |
|---|---:|---:|---:|---:|
| V → A (control / контроль) |160|160|160|160|
| U → M |0|0|160|160|
| V → U → M |0|0|160|160|
| A → U → V |0|160|160|160|
| M → U → A → V |0|160|160|160|
| V → A → M → U (24 B) |0|0|0|160|

Each family accounts for 160 cross-compiler queries. The learner received all four concrete V → A pairs during calibration. The other five full sequences were withheld. U → M was absent even as a transition. Both transitions of A → U → V and all three of M → U → A → V had been observed separately.

## What the analyzer knew

The six builds and 84 procedures per build are frozen from the earlier experiment. There are 24 adapted FFmpeg, WebP and Redis routines, 36 controls and 24 independent rewrites. Apple Clang O0/O2, Clang 22 Oz/O2 and Zig translate-c ReleaseFast/ReleaseSmall with the non-LLVM backend yield 30 directed pairs, including 16 crossing Clang and Zig. Procedures repeat across builds. The results describe this corpus. See [manifest](manifest.csv), [provenance](sources.txt), [C corpus](build/loops.c), notices and [previous experiment](previous.csv).

The calling conventions are synthetic. The CL harness extracts real compiled calls and helpers, generates anonymous Wasm wrappers, and rotates each procedure through all six families. The scoring key is separate from search. Solvers receive the exported calling contract, memory access and execution outcomes. Source, wrapper instructions, donor identities as features and answer keys are excluded from learning. The generator and learner run in one process.

The experiment supplies **four encoder templates** and a terminal record. The learner discovers viable parameter values and transitions by executing examples. It can propose new orderings and sizes. This is bounded grammar induction over a supplied vocabulary. The benchmark does not establish discovery of arbitrary new data types.

* **V** carries a count and a variable inline copy of the first n input bytes. Its child starts after the payload.
* **A** holds a count and n rows. Each row has a 32-bit index and 32-bit value plus padding. The donor reads both fields. Its child begins after the last row.
* **U** is a tagged union. Even counts use a source pointer. Odd counts use an end pointer and a source pointer. The arms have different lengths. The donor checks the tag and range.
* **M** carries a pointer and capacity for the second output. The terminal supplies the primary destination and any omitted source or secondary pointer.

The canonical call takes source, primary destination, n and auxiliary destination. The adapter returns the original scalar and first destination byte. The primary operation is unchanged. The auxiliary contract is deliberately synthetic. For each index below n it emits the primary byte plus twice the original source byte, modulo 256. V and A supply the input contributions where present. The reference computes this independently. Calls use n from 0 through 64, disjoint buffers, a 2,048-byte wire area at 12,288 and a private backup at 65,536. Runtime checks on lengths, tags and address ranges are useful discovery signals. The adapter restores the wire area on normal return.

## Learning and execution

```
40 anonymous calibration modules
  → try primitive encoders, then pairs
  → 8 encodings + 32 transitions
  → grow candidate records recursively
  → check the second output and guard bytes
  → compare scalar and primary memory effects
  → emit an adapter and execute both Wasm modules in V8
```

1. [Calibration](calibration.csv) tried 25 primitive encodings. Candidate header sizes and strides are on a four-byte grid through 28. The learner tried pairs of successful encodings for unexplained examples. No example gave a target layout as a label.
2. [Grammar search](toolkit/pipelines/recursive-abi/rules.lisp) explores records outermost first, with a deterministic shuffled order within each depth. Cold search starts from all 25 choices. Whole replays 40 successful programs. Edges admits 224 paths through observed transitions. Compose tries 632 paths over the eight learned encodings. Extend adds plans with one new parameter, proposed by adding the greatest common divisor of observed differences to the largest observed value. It proposed A24, M24, U16 and V20 without a target hint. All methods have the same ceiling of 2,048 plans per donor. The main grammar permits up to four layers and one occurrence per kind. All 504 extended plans matched the hidden layout exactly, with 48 distinct programs. At a limit of 512 plans only 397 of 504 would have been found.
3. [Discovery](discovery.csv) accepts the first plan satisfying four diagnostic calls. [Retrieval](toolkit/pipelines/recursive-abi/search.lisp) reuses eight shared fingerprints, distinguishing probes from sibling exports, up to three additional probes and eight screen inputs. The main search uses the CL interpreter for calls with a CL wire encoder. Verification executes independently generated Wasm caller code. Logical discovery calls are counted per method, even when an earlier method cached them. The final calls column in each per-method search CSV is incremental cache activity.
4. [V8 verification](verify.mjs) runs the original 192 fixtures plus 65 fresh ones covering every legal length. Checks include both outputs, scalar return, caller byte, surrounding memory, restored scratch and stack pointer. The reference compiler's private stack is excluded. 21,600 decisions produced 2,520 distinct selected substitutions across methods and 647,640 held-out executions, plus 504 positive controls. Over all 30 directed pairs Extend passed 1,800/1,800 same-source and 720/720 rewrite searches and declined 1,800/1,800 absent queries. This is finite testing of bounded calls.

## Harder follow-up

| Stress / Проверка | Frozen / Исходный | Depth 5 / Глубина 5 | Wider / Расширенный |
|---|---:|---:|---:|
| V → A → M → U → V |0/84|84/84|84/84|
| A = 20 B |0/84|0/84|84/84|
| V = 20 B, A = 24 B |0/84|0/84|84/84|

These 252 cases test adapter discovery for an individual donor against the corresponding compiled procedure. They are separate from the main retrieval results. Each row uses all 84 procedures distributed across the six builds. The frozen main grammar declined every case. The depth extension added 632 five-layer paths with a repeated kind, known transitions and a memory limit. After observing the two remaining failures, a **post-hoc** expansion added 1,387 paths allowing one arbitrary size from the original grid or two simultaneous extrapolations. It reached 3,759 candidate plans in total. Every recovered stress plan matched its key and passed all 257 executions. The follow-up is exploratory and used a larger budget.

## Replay

Use a clean unpacked directory, cl-repo, SBCL and Node. Initial package installation may need registry access. asdf-wasm loads the six original binaries. A clean replay reproduced 16 generated CSVs, every Wasm module and emitted WAT file byte for byte. The demo and earlier comparison are snapshots. The [demo adapter](adapters/v4_a24_m8_u12.wat) was found on attempt 1,140.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
shasum -a 256 -c SHA256SUMS
```
