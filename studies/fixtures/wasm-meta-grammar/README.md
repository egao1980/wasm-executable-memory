# Inferring a Wasm calling convention from memory reads

[Live Wasm demo](demo.html) · [Русский](README.ru.md) · [Search results](summary.csv) · [Structural checks](structures.csv) · [Stress tests](stress-results.csv)

**All four hand-written record encoders were removed from the learner.** It derived executable store equations from successful and trapped calls, then learned eight reusable transformations from the 40 calibration modules. Composing the transformations solved 640 of 800 unseen-family searches. Extrapolating their coefficients solved the other 160. The strongest limitation showed up in the repeated-payload test. The donor did not read one copy of its input, so the inferred caller never wrote it.

## Same binaries, two ways to learn

| Method / Метод | Clang ↔ Zig / 960 | Unseen / 800 | Rewrites / 384 | New rewrites / 320 |
|---|---:|---:|---:|---:|
| Calibration plans only / Готовые планы |160|0|64|0|
| Prefixes without alignment / Префиксы без выравнивания |524|364|214|150|
| Learned composition / Композиция |800|640|320|256|
| Composition + extrapolation / С экстраполяцией |960|800|384|320|
| Direct trace, one formula / Трасса без ветвления |160|0|64|0|
| Direct trace, inferred branches / Трасса с ветвлением |960|800|384|320|

The first four methods learn only from calibration traces. During transfer they try candidate records on the target using ordinary calls, traps and final memory. The last two trace the target directly and fit it independently. The same process collects both datasets for paired analysis. Target traces do not select or rank calibration rules. The full run was developed on this synthetic corpus. The alignment improvement was added after inspecting an ambiguous fit.

Counts are substitutions passing all 257 execution cases. First-choice recognition and successful reuse coincided in these trials. Unseen excludes the familiar two-component control. Rewrites remove the original procedures and offer independently authored equivalents. All methods rejected every one of the 960 missing-donor queries. On all 30 directed build pairs the two best methods each passed 1,800 same-source and 720 rewrite searches and rejected 1,800 absences. These are correlated repeats of a small function set.

## Evidence and assumptions

* Six frozen builds of 84 procedures. The first 24 were adapted from FFmpeg, WebP and Redis, followed by 36 controls and 24 rewrites. Apple Clang O0/O2, Clang 22 Oz/O2 and Zig translate-c with its non-LLVM backend at ReleaseFast/ReleaseSmall give 16 Clang ↔ Zig directions. See [manifest](manifest.csv), [provenance](sources.txt), [C corpus](build/loops.c) and notices. Source and original caller implementations are excluded from inference.
* Calling conventions are synthetic wrappers around real compiled procedures. The known public contract includes a two-argument donor call taking a record pointer and count, disjoint buffers, count 0–64, a 2,048-byte workspace and a scalar result. A second output must equal the primary byte plus twice the source byte modulo 256 for each input position. The canonical adapter accepts three pointers and a count. It returns the scalar and first destination byte.
* The learner uses a general language of little-endian stores, address arithmetic, literals, a count, indices, pointer values, pointer plus length, input bytes and small periodic partitions of length. There are no supplied array, union, variable-record or output-descriptor constructors. It can infer operational patterns in this language. It cannot establish a source-level type or an arbitrary discriminator from these observations.
* [Instrumentation](toolkit/pipelines/meta/meter.lisp) mechanically inserts a load observer via wasm-protocol. It records effective addresses and widths inside the argument area during execution, including before a trap. The inference code receives no instruction identifiers, wrapper disassembly, layouts, successful caller snapshots or scoring labels. This requires observable memory reads, a stronger capability than seeing only input and output snapshots. The original uninstrumented modules are used for matching and verification.

## From observations to rules

```
blank record → load addresses and widths → change one word → call again
       ↓
  fields and output dependencies at n = 4…11
       ↓
  offset = base + slope × n + stride × i
       ↓
  choose smallest fitting period → infer translated suffixes → emit Wasm
```

1. [Active probes](toolkit/pipelines/meta/observations.lisp) grow the observed read set by trying small values, buffer pointers and pointer arithmetic. They test for bounded indices, assign distinct indices and vary potential data fields one at a time. Changed output positions identify input dependencies. [Observations](observations.csv) include the inferred writes. The calls column repeats the total per module and length.
2. [Fitting](toolkit/pipelines/meta/induce.lisp) groups fields by width and value source, detects repeated runs and fits affine offsets. When a single fit fails it tries residue classes modulo 2–4 with at least two observations per class. It checks bounds and overlap over all legal lengths. Four sampled lengths gave the same plans as eight in this dataset. The main experiment used eight. [Store equations](programs.csv) describe 128 distinct adapters.
3. [Factoring](toolkit/pipelines/meta/factor.lisp) searches for examples where one observed prefix is followed by another plan translated in memory. Fields present exactly once per training observation can move into the prefix. Identical reads can conceal different padding. Voting for a common location of the trailing fields separates these variants. The eight [learned transformations](rules.csv) fall into four operation patterns. Search uses at most one occurrence of each inferred pattern. For isomorphic transformations it also tries continuing the numeric coefficient differences once, with at most one extrapolated transformation per program.
4. [Selection](toolkit/pipelines/meta/match.lisp) tests proposed records on four ordinary diagnostic calls. Retrieval uses the prior eight shared effect fingerprints, sibling discrimination probes, up to three additional probes and eight screening cases. The key constructs trial pools and scores answers. No learned embeddings were needed. Calibration used 25,924 traced calls. On the 504 targets transfer with extrapolation used 242,143 additional fitting calls. Direct discovery needed 427,700 traced calls plus 2,016 fitting calls. These are logical calls before retrieval and verification. [Cost](cost.csv) and [features](features.csv) separate the stages.
5. [Independent scoring](verify.mjs) executes each generated Wasm adapter with the original donor in Node/V8 against the query binary. It checks returns, both buffers, guard bytes, scratch restoration and stack pointer. It uses the previous 192 cases and 65 more covering each legal length. A separate capture compares all 2,048 argument bytes against the original caller at call time. Old caller binaries are in scoring/ only. A clean run reproduced all 19 generated CSV files and 128 Wasm/WAT pairs. Across six methods there were 25,920 decisions, 2,520 distinct substitutions and 647,640 held-out main comparisons. No finite test proves equivalence.

## What the learned programs contain

On the main bank, post-scoring found **420/420 variable byte streams, 336/336 arrays with the correct row stride and 420/420 tag-dependent layouts**. [Structural scoring](structures.mjs) recognizes a stream by consecutive input-byte stores, records by parallel index and data stores sharing a stride, and a union by a changing tag and a branch-specific end pointer. These names are interpretations of learned stores. They are assigned after search.

For the [digit filter](adapters/p043.wat) the learner placed input byte i at 4 + i and at 12 + n + 24i. It put the tag at 16 + 25n. The destination pointer appears at 32 + 25n for even lengths and 40 + 25n for odd lengths. The demo captures these bytes just before the real call. All 504 main layouts matched their reference wire bytes across all fixtures.

## Stress cases

| Family / Семейство | Transfer / Перенос | Direct trace / Трасса | Exact bytes / Точные байты |
|---|---:|---:|---:|
| Repeated payload / Повтор блока |0/84|84/84|0/84|
| 20-byte rows / Шаг 20 байт |0/84|84/84|84/84|
| Two new sizes / Два новых размера |0/84|84/84|84/84|

Each row is a separate set of 84 adapter-discovery tasks, not a retrieval pool. The transferred grammar declined every stress case. Direct observation solved all 252 without changing the equation language. In the repeated family the second payload replaces the first before the donor consumes the data. Reads reveal the first count and how far to advance, but not the unused bytes between them. Each of the 84 resulting adapters differed on 255 of 257 wire captures and still passed all 257 behavioral tests. Preserve this distinction when admitting a candidate to executable memory.

## Reproduce

Use an unpacked copy with cl-repo, SBCL and Node. The first run may need registry access. asdf-wasm loads the compiler outputs. The HTML demo is self-contained. The clean run took about two minutes here.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
node structures.mjs
shasum -a 256 -c SHA256SUMS
```
