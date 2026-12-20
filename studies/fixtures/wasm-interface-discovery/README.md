# Discovering and reusing opaque Wasm interfaces

[Interactive demo](demo.html) · [Русский](README.ru.md) · [Observations](observations.json) · [Interface scores](interfaces.csv) · [Pair audit](bridges.csv) · [Compiler results](scores.json)

**The analyzer could translate between unrelated calling conventions, but could not reliably decide that two procedures were equivalent.** It generated all 756 valid ordered substitutions among seven accessible implementations of each of 18 synthetic computations. An additional challenge with 15 near-matches left 70 incorrect pairings after extensive testing.

## Two different questions

1. Can we discover how to invoke a module, and how to replace it with another opaque module? The new suite supplies anonymous exports only. Both sides of each substitution are discovered. No canonical caller, signature template, successful invocation or reference answers enter this search.
2. Can that discovery still satisfy an existing application? The earlier 796 modules are unchanged. After discovery, the old application provides behavioral examples for linking. Verification uses the original compiled procedures. This second experiment measures compatibility with a known client.

The full set has 955 modules. Each exposes one anonymous function f and two pages of linear memory. The harness reverses selected pairs of identically typed arguments. The analyzer reads the declared parameter and result types from the binary. Argument **meaning** requires experiments. The public signatures of the new suite span 0–9 arguments and 0–4 native results, including i64. Source, generation recipes, old adapters and scoring keys do not enter discovery.

## What the analyzer sees

```
Wasm type section + traps + ordered loads and stores
                ↓
move each candidate pointer and follow dependent addresses
                ↓
     stable locations                  variable layout
     read before write                 repair a failing call
     direct and indirect cells         vary scalar and fit offsets
                ↓                              ↓
match anonymous inputs/outputs         link to application examples
                ↓                              ↓
generate Wasm adapters → replay against uninstrumented Wasm
```

[Common Lisp instrumentation](toolkit/pipelines/interfaces/interface.lisp) uses [the observer](toolkit/pipelines/contracts-abi/meter.lisp) and wasm-protocol. It records first-page scalar accesses up to the 12,288-event limit. [Active probes](observe.mjs) vary arguments, follow relocated accesses, and keep independent address and value slots. A successful call can be misleading. In the first attempt, a pointer containing all ones wrapped into low memory after addition. Checking relocations on successful calls recovered all 18 indirect cases. These refinements were made on this corpus.

* **Stable cells.** Separate initial reads from writes. Combine memory channels with native arguments and results. Split i64 into two candidate 32-bit lanes. [Lift and match](lift.mjs) compares output signatures on uniform inputs, then perturbs one input at a time to align positions. Ambiguous rankings abstain. Emit a Wasm wrapper with the query signature around an unmodified donor. The wrapper saves the first page into reserved scratch, marshals inputs, invokes the donor, captures all outputs, restores memory and publishes the result.
* **Variable layouts.** Try scalar dimensions and progressive initialization when direct invocation fails. Infer unconstrained payload fields, indices, literals, pointers and endpoints at lengths 4–11. [Common Lisp induction](toolkit/pipelines/contracts-abi/induce.lisp) fits affine offsets and small periodic branches. It produced 128 anonymous store plans across 796 modules. [The linker](match.mjs) explores permutations of address slots and possible payload sources separately for each branch.

The 609,970 discovery calls exclude later matching, sweeps and validation. [Observations](observations.json) contain inferred slots, access counts, per-export call counts and refusals. See [plans](programs.csv), [arm bindings](bindings.json) and compiled/ for WAT and binaries. The compiled directory includes deliberately failed research candidates. Inspect [the pair audit](bridges.csv) before using any result.

## Blind replacements

The [generator](suite.mjs) produces 18 integer computations, each with eight presentations. These are small synthetic functions. Their arithmetic is shared, and the packaging, field ordering and addresses vary. Seven presentations are accessible — native scalars, fixed addresses, separate pointers, inline records, packed words, mixed returns and memory, and nested pointers. The eighth requires an undisclosed constant.

* Logical input and output counts agreed with the evaluator for 126/126 accessible exports. The learner declined all 18 guarded ones. Thus coverage was 126/144 exports and 756/1,008 ordered substitutions when guarded variants are included. Of the 252 skipped directions, each has a guarded endpoint.
* [The independent execution check](check-cells.mjs) compared the original query with a generated adapter calling a different donor. Each of the 756 accessible ordered pairs passed 257 cases, for **194,292 successful calls**. Tests changed arguments, raw initial memory and pointer positions, and compared all returned values and both memory pages. The second page starts cleared and is reserved for scratch. The evaluator uses the inferred roots to construct calls.
* The 15 additional near-matches have identical signatures to their scalar originals. The analyzer recovered their input/output counts as well. Five change behavior for negative inputs, five at one undisclosed 16-bit value, five at one undisclosed larger value. Each adds 14 tempting directions, seven in each direction. They were added after the first successful run to measure false acceptance.

| Pair filter | Valid retained | Incorrect retained | Precision |
|---|---:|---:|---:|
| Initial signatures and one-input probes |756|210|78.3%|
| Five additional boundary probes |756|140|84.4%|
| All 65,536 uniform unsigned 16-bit values |756|70|91.5%|
| Additional 257 ordinary execution cases |756|70|91.5%|
| Evaluator supplies hidden counterexamples |756|0|100%|

The last row is a scoring intervention unavailable to the learner. The sweep sets all inputs to the same value. It covers only a diagonal in a multidimensional space. Precision depends on the deliberately constructed prevalence of near-matches. An example in [the demo](demo.html) returns a different fourth word at 95,978,571. The ordinary checks miss it. A concrete discrepancy rules out reuse. Agreement remains an empirical hypothesis.

## Earlier compiler benchmark

The bank has 504 donors from six builds of 84 procedures, with 40 calibration modules and 252 additional layout tests. It contains adapted FFmpeg, WebP and Redis routines, controls and rewrites. See [manifest](manifest.csv), [origins](sources.txt), build/ and notices/. Apple Clang O0/O2, Clang 22 Oz/O2 and Zig translate-c ReleaseFast/ReleaseSmall give 16 cross-compiler directions.

The [application service](requests.mjs) uses the old callers to produce observations only after induction. This workload still requests three buffers, a count and the legacy result format. The first 24 examples left two procedures indistinguishable. Automatically changing byte 1 of an all-255 input of length 32 separated them. The service selected that extra example across the pooled query set. This comparison uses richer linking evidence than the previous experiment.

| Trial | Clang ↔ Zig | All directions |
|---|---:|---:|
| Paired retrieval and execution |960/960|1,800/1,800|
| Rewritten donor replacing original |384/384|720/720|
| Refusal with target removed |960/960|1,800/1,800|

The [audit](audit.mjs) uses the prior 257 test cases for each selected replacement, including all lengths 0–64, returns, primary and auxiliary memory, guards and scratch restoration. All [252 additional layout tests](stress.csv) passed behaviorally. The old maximum was already 960/960. The gain is broader interface coverage. These builds and pairs are correlated.

## Limits and replay

This is a bounded research harness for trusted fixtures. It assumes one exported function, two memory pages, scalar trace visibility, little-endian words, limited pointer depth and disjoint scratch. It has two search strategies and finite probe budgets. Neither arbitrary Wasm APIs nor stateful calls, floating-point semantics, exceptions or imported services have been validated. The generated wrappers prioritize comparison fidelity over speed. Keep them in an experimental tier until stronger independent evidence justifies substitution.

Open demo.html offline. For replay, unpack a copy and run the following with cl-repo, SBCL and Node. The initial registry restore may require network access. The ASDF project includes asdf-wasm, wasm-protocol and the Lisp backend. No external model is needed. A fresh run reproduced the generated modules, adapters, observations and score tables byte for byte.

```sh
shasum -a 256 -c SHA256SUMS
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
shasum -a 256 -c SHA256SUMS
```
