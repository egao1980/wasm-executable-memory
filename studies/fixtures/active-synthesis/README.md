# Active synthesis and an executable Wasm image

Open [the bilingual demo](demo.html) locally to inspect the trial histories and execute the second image. [Memory generation 1](memory-v1.wasm) and [generation 2](memory-v2.wasm) are standalone, import-free Wasm modules. The custom section cl.memory.v1 contains machine-readable metadata, also exported as [JSON](memory-v2.json). This scratch experiment changes no repositories.

## How much did memory help?

The ten tasks are the same five-domain evaluation split as before. Training comprises 1,238 earlier exports plus 39 expressions learned from the other 15 tasks. Previous solutions to the ten evaluation tasks were excluded. All ten tasks were familiar to the designer, so the results measure retrospective engineering progress. Ten paired seeds change the initial examples and order of probes, giving 100 trials per arm. They do not create 100 independent applications.

| Query priority | Verified trials | All labels | Labels on 75 shared successes | Trials executing memory |
|---|---:|---:|---:|---:|
| Seeded random | 76 | 9,404 | 6,753 | 0 |
| Structural, frequency of literals | 79 | 4,061 | 3,218 | 29 |
| Behavior, earlier bank | 79 | 5,937 | 4,909 | 49 |
| Behavior, all memory | 79 | 4,637 | 3,739 | 49 |
| Shuffled behavior scores | 78 | 8,708 | 6,854 | 49 |
| Ascending byte values | 79 | 4,287 | 3,362 | 0 |
| Powers of two first, then ascending | 79 | 3,847 | 3,070 | 0 |

The [protocol](DESIGN.md) specifies the primary comparison. On 76 jointly verified random and full-memory trials the label count fell from 7,262 to 3,802, down 47.6%. The eight initial labels per trial are included. Excluding them, the counts are 6,654 and 3,194. All savings came from three tasks. ASCII equality saved 1,672 labels, the line-feed detector saved 1,312 and the narrow-loss predicate saved 476. Only searches for rare events or offsets consulted the priority list. The other task families used the same queries across strategies. Adding the 39 training fragments to the earlier bank saved 1,300 queries, entirely from finding the line-feed byte sooner.

Two extra deterministic controls were added after seeing the original results. The powers-first control beat both learned orders. Small constants are valuable in this benchmark. There is no demonstrated general sample-efficiency advantage over a good hand-written prior. Memory also reduced the cost of expressing selected programs after the transcript was closed. In the full-memory condition 49 verified trials actually called earlier fragments.

## What the agent sees

The [oracle process](experiment.mjs) sends each anonymous learner a seed, then only integer replies to individual coordinates. It uses the original independent JavaScript reference functions. A separate Node process runs the [learner](blind/active.mjs) with filesystem permissions restricted by condition. It cannot read the challenge or previous fits. No names, oracle implementations, reference trees or verifier responses are given to it. Every trial starts with four corners and four seeded coordinates. Queries are distinct and the 512-label cap includes the initial eight. The oracle logs coordinates, labels and reasons in [transcripts](checks/transcripts.json). Packed coordinate p equals 256x + y.

The learner tests a fixed language of shifted extrema, clipped affine functions, intervals, equivalence classes, sparse axis exceptions, bit groups, additive sections and translations. It splits ambiguous candidates by predicted disagreement, brackets boundaries, bisects nonlinear sections and tests up to eight fresh guard pairs before submission. Literal scores count the presence of a byte constant in each stored expression. Behavioral scores come from executing stored functions on slices where the other input is 0, 1 or 255. A fragment splits one vote among its slope changes. The shuffled control permutes scores. Probe ordering and matching implementation choices are deterministic for each seed. During development an omitted midpoint in the section fitter was fixed for every arm. No evaluation solutions were inserted.

The [linker](link.mjs) applies structural or behavior-preserving substitutions after learning, with complete checks on proposed semantic replacements. stack-wasm lowers the expressions using the previous batch ABI and loop. A terminal [verifier](gate.mjs) tests the emitted scalar functions over all 65,536 pairs and compares batch output and the complete memory contents of clean and traced builds. It separately checks 18 alias and boundary cases per passing build. The 556 submissions shared 19 distinct target-program pairs, requiring 1,245,184 scalar oracle checks after deduplication, plus the batch and boundary tests. Verification is separate from the active label budget. It supplies no new labels to the learner. This is finite-domain evidence, with no proof for unrestricted i32 inputs or general programs.

Eighteen builds passed. The same points-to-win candidate failed in one seed of every arm, despite fitting its inputs and passing eight guards. It disagreed on 10,326 pairs and was excluded from admission. Overlay and warehouse dispatch remained unsolved. The other misses were budget exhaustions. See [rejections](checks/rejected.json), [trial details](trials.csv), [per-task savings](breakdown.csv), [summary](stats.csv), [call counts](checks/countsprobe.csv) and [verified artifacts](checks/verifiedprobe.txt).

## Two separate roles for executable memory

**Knowledge extraction.** After the active experiment, prepare.mjs associates descriptions and provenance with the first verified cold build for each successful task. The [external Lisp planner](PLANNER.md) uses stack-wasm to read their binary apply functions and recover a restricted pure i32 expression language including recognized min and max helpers. It extracts 33 distinct nested expressions containing at least two operations. The image exports these plus the eight functions. Its metadata gives types, allowed byte inputs, effects, expressions, provenance, output range, behavioral fingerprints and complete output hashes. Roots are checked against their verified programs. Subexpressions receive behavior records, with independent equivalence checks when reused. This decoder is scoped to these scalar binaries and does not ingest arbitrary stateful modules.

**Post-deployment specialization.** [runtime.mjs](runtime.mjs) profiles a synthetic tile-map workload inside a live Node host. The host finds that 3,584 of 4,096 calls have y = 37 and calls a separate SBCL process to re-read the first image. The planner partially evaluates that routine, using stack-logic with the Datalog backend to compare the generic expression and a guarded version. Its objective counts one per operator and two units for the guard. For the hot input the estimate falls from 10 to 7. A branch preserves the generic implementation for every other value. The host checks all 41 exports and the fallback over every input pair before replacing its live reference. Generation 2 carries its parent's hash and decision record. It grows from 25,863 to 26,176 bytes. No elapsed-time improvement was measured. This is host-driven Wasm recompilation and replacement, with native JIT work left to the engine. The prototype has no scheduler, process isolation, general optimizer or autonomous kernel.

**Restart and reuse.** After reopening only the new image, the host uses 64 input/output observations to find a fragment for x + 2y without specifying its name, confirms it exhaustively, and uses it inside a weighted average. A deliberately perturbed contract that agrees on the 64 probes fails the exhaustive check. See the [runtime receipt](checks/runtime.json).

## Bytecode and WAT search

[Search results](search.json) cover ten alternate implementations of five tasks, queried against the eight original scalar routines and 1,277 earlier exports. [The retrieval test](search.mjs) uses cosine similarity on sparse counts of sequences of one to three bytes of the function body or one to three WAT instructions. WAT keeps immediates and normalizes call indices. A third representation expands helper bodies between boundary markers. The behavioral baseline uses the number of matching outputs at 64 fixed points, with unused function arguments set to zero. Ties use the worst rank. For the hybrid, behavior takes precedence and WAT resolves ties.

| Representation | Correct first | Correct within five |
|---|---:|---:|
| Wasm body bytes | 9 | 10 |
| WAT instructions | 9 | 10 |
| WAT with helper bodies | 7 | 10 |
| Behavior | 9 | 9 |
| Behavior with WAT tiebreak | 10 | 10 |

The narrow-loss task had 94 false fingerprint matches. The hybrid was tried after observing that collision. The sample is small and all variants use the same emitter. These are lightweight feature vectors, with no trained neural model or independent compiler comparison. A practical initial index can keep exact byte identity, normalized typed code and behavior in separate fields. Use text embeddings to propose relevant descriptions and keep execution checks mandatory for substitution. A fair test for learned byte or WAT embeddings would hold out whole algorithm families and compilers.

## Replay

Run `sh replay.sh` in a scratch copy with Node 26, SBCL, shasum and the ASDF systems listed in stage.sh installed. The launcher uses the existing cl-repository cache or CL_SOURCE_REGISTRY. It checks the design inputs, regenerates the training bank, runs 700 trials, verifies and builds the two images, tests retrieval and compares output hashes. BASE.md and CROSS.md are inherited compiler notebooks. stage.sh loads only shared definitions and the requested stages. Run `node runtime.mjs` to reproduce only the live upgrade using the packaged core and installed planner. The interactive document was tested with a minimal DOM and actual Wasm execution, without a visual browser inspection.

## Кратко по-русски

Агент начинает с восьми наблюдений и сам выбирает следующие пары байтов. На 76 общих успешных запусках семантическая память снизила число запросов с 7 262 до 3 802. Весь выигрыш дали три задачи. Простой порядок проверки степеней двойки оказался ещё экономнее. Проверка выполняется отдельно и не сообщает агенту правильные ответы.

Внешний планировщик на Common Lisp извлёк из восьми программ 33 фрагмента. В образе Wasm хранятся код, контракты, происхождение и поведенческие признаки. После профилирования планировщик специализировал одну процедуру под частый аргумент. Перед заменой проверены все пары входных байтов. Оценка стоимости частого пути снизилась с 10 до 7 операций. Ускорение по времени не измерялось.

Поиск по байтам и WAT по отдельности дал 9 верных первых результатов из 10. Сочетание поведения и WAT дало 10 из 10 на этой небольшой выборке. Использованы простые векторы признаков без обучения нейросети.
