# Recursive synthesis from verified WebAssembly

Open demo.html offline in English or Russian. Select a memory snapshot to see the same twelve held-out requests, or change a pixel to execute a linked application, its constituent programs, and its standalone specification.

## Finding

Eight verified applications contributed two distinct new arithmetic functions. After three batches of eight requests, the growing bank contained 48 usable functions including the 27 original ones. On the same twelve withheld tasks, successful synthesis rose from 0 to 2, 5 and 7. A separate follow-up allowing deeper arithmetic search with the final memory solved 9. All eight familiar-family tasks and one of the four controls passed in that follow-up.

| Memory and search | Batch 1 / 8 | Batch 2 / 8 | Batch 3 / 8 | Held out / 12 | Total / 36 |
|---|---:|---:|---:|---:|---:|
| Original, fixed | 3 | 0 | 0 | 0 | 3 |
| Add previous verified work once | 7 | 0 | 0 | 0 | 7 |
| Grow from the original bank only | 3 | 1 | 0 | 2 | 6 |
| Add previous work and keep learning | 7 | 7 | 5 | 7 | 26 |
| Deeper search using original functions | 8 | 4 | 0 | 3 | 15 |

The first four arms have the same two-function combination limit. More stored functions increase the number of combinations, and a learned function can contain many original operations. The arms have different compute costs. No runtime speedup was measured. The last row uses a deeper meet-in-the-middle search without any learning. It can combine two expressions, each of one or two original functions. The combined follow-up is reported separately in checks/extra.csv because it was added after seeing the primary results.

## What the planner got

1. The frozen arithmetic catalog contained 2,209 functions. The earlier solver recognized 27 as checked affine transformations on three bytes. The 19 original loop pools supply control flow. The eight seed applications, plans, tests and Wasm contracts are in seed/. Only verified builds are admitted. The deliberately corrupted seed is retained exclusively as a negative test.
2. The learner rereads each contract, the plan's memory layout, chosen expressions, temporary assignments and traversal, and the emitted implementation. It reconstructs the loop from the plan, compares it to the binary and checks each copied function against the current bank. It then lifts the unrounded calculation from the actual function bodies by substituting local indices, composing the selected adds and subtracts and separating off the rounding bias and shift. It checks the resulting coefficients and intercept against the requested row. A unique three-coefficient vector becomes an executable bank function. A bias difference can be corrected at the next call site. Several different schedules have identical arithmetic.
3. The planner uses ordinary Wasm calls to the learned functions in the generated module. Calculation bodies are flattened at admission, so application ancestry in the TSV is distinct from runtime call depth. The bank is emitted as Wasm, then decoded again for use. See learned/recursive-4.wasm and learned/recursive-4.tsv. Function IDs from 3000 are local to each experiment arm. IDs above 5000 are temporary expressions of the deeper search.
4. A batch is solved against one immutable snapshot. Tests run before admission to the next batch. No arm borrows from another. There is no within-batch learning or retroactive credit. The 12 held-out solutions are excluded from both arithmetic and application memory. The eight held-out in-family requests and four controls are evaluated repeatedly on the same snapshots in checks/curve.csv. Their results do not guide any training update.
5. The 32 related requests were deliberately constructed as fixed-point combinations of three earlier color projections. The compiler sees only individual executable byte contracts with flattened integer coefficients and effects. Their triplets in RECURSION.md describe the benchmark generator. The four out-of-family controls use coefficient triples (299,587,114), (2126,7152,722), (1,2,1) and (1,0,−1), normalized with a binary shift. They test arithmetic transfer. All 36 request binaries were pinned before scoring. No third-party source was read.

### Example of ancestry

For held-out r4-01, the linked app calls original function 107 and learned function 3016. The latter came from r3-02, which combined 3004 and 3010. The path through 3010 includes r2-02 and r1-03. In turn r1-03 uses 3000, extracted from the previously synthesized mix application. The earlier mix application used functions 105 and 106 from the WebP catalog. The new target coefficients were (95799,26761,102712). See apps/recursive-r4-01.plan.sexp.

### Neighborhood check

checks/grid.csv enumerates all nonzero integer weight triples in [−4,4]³, excluding every request weight already used. Of the remaining 700, the arithmetic index matched 14 initially, 25 after seed admission, then 86, 221 and 318. The deeper original-only search matched 98. This supplementary check measures exact coefficient reachability. It does not count compiled programs or prove end-to-end execution. The grid is closely related to the training distribution.

## Second experiment with entire applications

The application experiment was designed after the arithmetic benchmark. Its three requests describe nested per-pixel arithmetic with rounding after each transform. The pixel functions are straight-line Wasm without donor names or calls. The matcher expands admitted byte formulas and compares normalized instruction sequences for the supported grammar. It requires compatible packed layout, overlap rule and scratch budget. The compiler supplies the two-child wrapper, preflight, scratch placement and memory.copy. Selection uses the first compatible pair in stable order. It does not discover arbitrary buffer allocation strategies.

| Job | Chosen calls | Linked bytes | Flat candidate chains | Compatible pairs examined with feedback |
|---|---|---:|---:|---:|
| 1 | mix → learned r2-07 | 816 | 76 | 76 |
| 2 | packed → Job 1 | 1,481 | 304 | 4 |
| 3 | mix → Job 2 | 1,959 | 1,216 | 4 |

The same four eligible packed transforms and 19 single-output applications are available as the starting library. The extra packed transform was synthesized from previously verified arithmetic using 304 candidate plans. The flat counts are exact-depth possibilities including alternative implementations. Each job can be matched by a sufficiently deep flat enumeration. Only Job 1 fits the two-application limit without feeding back completed jobs. The four choices at depth three are incremental, after the previous two jobs were solved. The counts in checks/paths.csv describe search-space sizes. Runtime was not measured.

The linked files export run(src,dst,n) and import only env.memory. The input occupies 3n bytes. There is one output byte per pixel and trailing scratch of d × (3n + 3) bytes for n > 0, where d is the job number. Source and destination including scratch must be disjoint. The wrapper refuses invalid spans with zero before writing. Empty requests need no scratch. The -calls versions link through explicit dependencies to measure which children run. Job 3 executes mix, packed, mix and the r2-07 application in that order. Over 256 batches the trace recorded 512 mix calls, 256 packed calls and 256 r2-07 calls. We compared all bytes of the trace and standalone versions. For bars.rgb, Job 3 wrote 57,600 output bytes and used 518,409 scratch bytes.

## Verification and scope

Every successful build in the main comparison was run against the original Wasm byte oracle on all 16,777,216 input triples. The harness compared entire memory and status in another 194 calls per build, or 11,058 calls across 57 successful builds. The same checks cover the repeated holdout and deeper follow-up builds. The packed component was checked over all triples and four invalid requests. Each linked job passed all triples and 100 additional memory-layout cases. The execution tests cover a finite input domain with sampled buffer layouts. General correctness for arbitrary memories remains unproved. The planner and verifier trust local artifacts, the Wasm decoder, host engine, checked arithmetic model and fixed wrapper. Do not use arbitrary untrusted files as build inputs.

The benchmark tests directed transfer within a designed family. The recurring search limit is the number of callable building blocks in one step. A direct compiler multiplying by the contract's arbitrary coefficients would bypass the reuse question. The empirical gain concerns code the planner can construct from memory under its restricted grammar.

## Run

From an extracted copy, with Node.js (tested on 26.15.0), no npm dependencies are needed.

```sh
shasum -a 256 -c SHA256SUMS
node run.mjs 3 bars.rgb trial.raw
cmp bars.raw trial.raw
node job.mjs 3
node demo.mjs
```

Use packed RGB24 for your own inputs. The output is a raw feature byte per pixel. The CLI refuses an existing output file. demo.mjs rebuilds the bilingual page and runs 1,536 comparisons with simulated controls. The browser layout has not been inspected.

For a full rebuild, run `sh replay.sh` in a scratch copy. It overwrites generated fixtures and results. It needs SBCL 2.6.11 and ASDF with the cl-stack systems listed in replay.sh. The launcher can use the local cl-repository cache. No installation or network access occurs. It runs the shared code in engine/BUILD.md and the learner in RECURSION.md. Each stage starts a new Lisp process and reads admitted artifacts from disk. The gate scripts regenerate receipts under checks/. The final check compares 160 pinned files against repeat.sha256. The original seed planner and arithmetic catalog are supplied for reproducibility. Keep notices/ and check source licenses before redistribution.

## Кратко по-русски

Откройте demo.html и выберите «Русский». Ранее собранные приложения дали две новые вычислительные функции. После трёх раундов в памяти было 48 функций вместо 27. На одних и тех же двенадцати отложенных задачах число решений выросло с нуля до двух, пяти и семи. Дополнительный углублённый поиск с накопленной памятью решил девять задач.

Каждый успешный результат проверен на всех 16 777 216 входных цветах. Во втором опыте приложения стали элементами следующих приложений. Третья программа действительно вызывает четыре компонента. Из 1 216 возможных цепочек осталось четыре совместимых варианта последнего шага благодаря ранее проверенной части программы. Это оценка пространства поиска. Ускорение выполнения не измерялось. Задачи специально построены вокруг семейства цветовых преобразований.
