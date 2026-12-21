# Wasm executable memory

A running program can keep what it learns. This experiment extracts functions from WebAssembly binaries, stores them with their contracts and specializes one frequently used routine without losing its original behavior.

## Run with Common Lisp

[Engine comparison and commands](engines/README.md) · [По-русски](engines/README.ru.md). Four studies run entirely in Common Lisp. The other 23 use the Lisp runner with some JavaScript stages. Replay 1,241 captured calls from all 27 studies offline with `wasm-backend-lisp`.

```sh
git submodule update --init --recursive
sh engines/run.sh replay "$(mktemp -d)" wasm-reuse resize-discovery blind-study learned-embeddings
```

## Replay the research

The [study catalog](studies/README.md) covers 27 experiments from extracting a function to discovering an opaque interface. [По-русски](studies/README.ru.md). The shared [toolkit](https://github.com/egao1980/wasm-analysis-tools) is pinned once under verification/tools. Initialize it before running any builds.

```sh
git submodule update --init --recursive
node studies/replay.mjs list
node studies/replay.mjs wasm-reuse /tmp/wasm-first-run
```

## Try it

Run `git submodule update --init verification/tools` and then `node verification/replay.mjs --saved` to reproduce 70 incorrect Wasm substitutions that survived ordinary tests. The [experiment](verification/README.md) uses a pinned revision of the [public Wasm analysis tools](https://github.com/egao1980/wasm-analysis-tools) to check 756 equivalent pairs under an explicit memory contract.

Run `node inspect.mjs` with Node.js to load [the second image](memory-v2.wasm) and compare its tile address calculation with the original. Run `node inspect.mjs k3 7 9` to call a recovered fragment. It returns 25.

The image needs no imports. Its [index](memory-v2.json) is also inside the Wasm file. The external planner uses [wasm-protocol](https://github.com/egao1980/wasm-protocol), [wasm-backend-lisp](https://github.com/egao1980/wasm-backend-lisp) and [logic-protocol](https://github.com/egao1980/logic-protocol) with Datalog.

## How it works

**Knowledge extraction.** The [active synthesis experiment](https://github.com/egao1980/wasm-active-synthesis) supplies eight verified [annotated inputs](annotations.json). The [external Lisp planner](PLANNER.md) uses stack-wasm to read their binary apply functions and recover a restricted pure i32 expression language including recognized min and max helpers. It extracts 33 distinct nested expressions containing at least two operations. The image exports these plus the eight functions. Its metadata gives types, allowed byte inputs, effects, expressions, provenance, output range, behavioral fingerprints and complete output hashes. Roots are checked against their verified programs. Subexpressions receive behavior records, with independent equivalence checks when reused. This decoder is scoped to these scalar binaries and does not ingest arbitrary stateful modules.

**Post-deployment specialization.** [runtime.mjs](runtime.mjs) profiles a synthetic tile-map workload inside a live Node host. The host finds that 3,584 of 4,096 calls have y = 37 and calls a separate SBCL process to re-read the first image. The planner partially evaluates that routine, using stack-logic with the Datalog backend to compare the generic expression and a guarded version. Its objective counts one per operator and two units for the guard. For the hot input the estimate falls from 10 to 7. A branch preserves the generic implementation for every other value. The host checks all 41 exports and the fallback over every input pair before replacing its live reference. Generation 2 carries its parent's hash and decision record. It grows from 25,863 to 26,176 bytes. No elapsed-time improvement was measured. This is host-driven Wasm recompilation and replacement, with native JIT work left to the engine. The prototype has no scheduler, process isolation, general optimizer or autonomous kernel.

**Restart and reuse.** After reopening only the new image, the host uses 64 input/output observations to find a fragment for x + 2y without specifying its name, confirms it exhaustively, and uses it inside a weighted average. A deliberately perturbed contract that agrees on the 64 probes fails the exhaustive check. See the [runtime receipt](checks/runtime.json).

## Reproduce the upgrade

Run `sh replay.sh` from this directory. Full replay uses Node 26, SBCL, shasum and the installed ASDF systems listed in [stage.sh](stage.sh). Set CL_REPO_SYSTEMS if your cl-repository cache is elsewhere. The compiled images and [captured run](demo-output.txt) are included. Use the checked-in examples in a trusted environment. The planner handles this restricted language and assumes these known inputs.

This is a research demo related to [cl-stack#996](https://github.com/egao1980/cl-stack/issues/996). The WAT-session interface is separate work.
