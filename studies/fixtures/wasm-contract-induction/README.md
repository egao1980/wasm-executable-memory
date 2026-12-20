# Inferring a Wasm contract by calling the binary

[Run the bilingual demo](demo.html) · [Русский](README.ru.md) · [Inferred contracts](contracts.json) · [Results](summary.csv) · [Counts](totals.csv)

**A single build gave enough evidence for 914 of 960 cross-compiler replacements without a wrong substitution.** The analyzer declined 46. Consulting other builds restored the previous known-contract result of 960/960. The most useful precondition came from a counterexample. For 252 of 504 procedures, setting the source and primary destination to the same address changed the results silently.

## What the learner knew

We reused 40 calibration modules, 504 main donors and 252 stress modules. The six builds contain the same 84 procedures each, including 24 adapted from FFmpeg, WebP and Redis, 36 controls and 24 rewrites. The compiler variants are Apple Clang O0/O2, Clang 22 Oz/O2 and Zig translate-c with the non-LLVM backend at ReleaseFast/ReleaseSmall. See [manifest](manifest.csv), [source provenance](sources.txt), [corpus](build/loops.c) and notices/. The synthetic wrappers combine variable payloads, arrays, tagged branches and output descriptors.

We removed the argument order, buffer bindings, accepted ranges, auxiliary output equation, original callers and successful examples from contract inference. The harness reversed the two i32 arguments for half the calls by module. The learner saw the scalar result, traps, memory and ordered load/store events. It never used the source, name mapping or reference adapters to infer contracts. The anonymized module IDs retain the build group for the transfer experiment.

There are strong priors. The learner seeks a record and a nonnegative count among two integers, uses a 4 KiB candidate arena at 12288, expects three buffer pointers with a terminal write-only sink, and searches bounded integer, pointer, affine and periodic expressions. The caller convention for deployment is fixed. These observations cannot determine human intent or recover every possible ABI. Ordered traces reveal more than black-box input and output alone.

## From a trap to a callable procedure

```
move one argument → first read moves → record pointer
vary the other    → first read gated → candidate count interval
                                      ↓
blank record → satisfy one read at a time → move each nested pointer
                                      ↓
ordered reads and writes → identify buffers → fit stores by length and index
                                      ↓
compile adapter → compare outputs and writes → test the original binary
```

1. [Common Lisp instrumentation](toolkit/pipelines/contracts-abi/meter.lisp) adds scalar access tracing with wasm-protocol. [Probing](probe.mjs) observes addresses and widths even before a trap. Blank records are extended by trying values that cause progress. A relocated pointer should move the corresponding accesses. The observer uses the first page and rejects a full log of 12,288 events.
2. [Induction](toolkit/pipelines/contracts-abi/induce.lisp) fits store offsets as base + slope × n + stride × i, including small periodic branches, from lengths 4–11. [Emission](toolkit/pipelines/contracts-abi/emit.lisp) creates executable Wasm callers. The adapter accepts (x, y, n, z), returning a scalar and the first primary byte. It assumes a 2,048-byte scratch region. It does not enforce the learned preconditions.
3. [Retrieval](toolkit/pipelines/contracts-abi/retrieve.lisp) uses canonical query procedures as behavioral references only after generating candidate bindings. The trial harness uses the key for pool membership and scoring. Matching uses observed behavior. [Verification](verify.mjs) runs the original uninstrumented donors in V8 and checks returns, both output regions, scratch restoration and guard memory over 192 prior cases plus all 65 lengths. The oracle also compares 2,048 record bytes separately.

## Results

* All 796 modules yielded candidate plans. In the [main group](roles.csv), all 504 argument orders, count gates (0–64) and auxiliary buffers were identified. The three nested base addresses were accepted from 2048 to 60000 inclusive. All 36,288 held-out address boundary checks agreed at lengths 0, 1, 63 and 64. These are wrapper checks. They establish neither available capacity nor valid ownership.
* All three roles were correct locally in 484/504 modules. The other 20 had a tie on one branch. A global swap damaged the other branch. We added branch-specific swaps and a vote from unambiguous modules in the other five builds with matching store equations. This exploratory adjustment resolved all 20. The six builds are correlated, so this measures reuse within a repeated corpus.
* In [local field tests](checks.csv), both adjacent values failed for each of 6,046 inferred count, tag and end-pointer constraints across all groups at lengths 4 and 5. Other values may still work.
* [Stress results](roles.csv) gave behavioral agreement on 252/252 and exact record bytes on 168/252. The repeated-payload family ignores one copy. Its 84 missing byte sequences cannot be justified by execution alone.

| Clang ↔ Zig strategy | Top choice correct | Passed 257 cases | Failed | Declined | Rewrites passed |
|---|---:|---:|---:|---:|---:|
| Require visible destination changes |816|816|0|144|352/384|
| Abstain on role ties |914|914|0|46|380/384|
| Take first binding |928|914|10|36|380/384|
| Also try global swap |928|914|10|36|380/384|
| Try alternatives per branch |960|950|10|0|380/384|
| Transfer across builds |960|960|0|0|384/384|

There are 16 cross-compiler directions. The [prior known-contract baseline](scoring/summary.csv) also reached 960/960. Over all 30 build directions transfer passed 1,800/1,800 paired cases and 720/720 rewrites, and rejected all 1,800 absent targets. Correct retrieval can still select an invalid caller, as the ten failed branch alternatives show.

## What a memory contract can say

[Runtime measurements](runtime.mjs) track the highest byte touched plus one for reads, writes and reads before the first write to each byte in three separate 1,024-byte windows. This distinguishes an input dependency from a read of a freshly written result. The aggregate role classifications held for 504/504 donors. The auxiliary equation was fitted by searching small linear coefficients modulo 256. In 492 cases the fit was 2 × x + y_after. In 12 cases 3 × y_after gave the same observations. All passed the final inputs. Equivalent fits leave the underlying dependency uncertain.

The [first proportional model](conditions.csv) underestimated 12 histogram routines. Even one byte can select a high bin. We added a single-byte sweep and fitted a separate zero case and max(floor, k × n + b) for positive lengths. [Four procedures](followup.csv) still stopped early on too many probes. After adding 256 uniform length-64 probes, [final testing](sweep.csv) used 195 fresh calls per donor, with random bytes, printable bytes and digits ending in 255 across lengths 0–64. [All nine extents](final-effects.csv) were exact throughout for 410 donors, conservative for 94, and underestimated for none. Refinements followed observed errors and remain empirical.

Giving x and y identical starting bytes and then comparing separate and coincident addresses revealed 244 affected donors initially and 252 after refinement. Final tests confirmed those 252 with no additional witnesses. We did not test every partial overlap or other buffer pair. Treat a witness as a reason to keep buffers separate. A missing witness grants no permission to alias. Keep independent memory limits, isolation and runtime checks.

## Replay

The [machine-readable bundle](contracts.json) contains 756 main and stress contracts and 138 store plans. Inspect [adapter choices](adapters.csv) and adapters/ for the generated WAT and Wasm. The adapter targets the permuted harness interface recorded in [order.csv](scoring/order.csv). The demo embeds a donor with the original argument order. Open demo.html offline or run the following in an unpacked copy with cl-repo, SBCL and Node. The first dependency restore may require registry access. A clean replay reproduced the CSVs, contracts, metered modules and adapters byte for byte.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
node pack.mjs
shasum -a 256 -c SHA256SUMS
```
