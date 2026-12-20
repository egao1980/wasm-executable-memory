# Parameterized procedures from compiled WebAssembly

Open families.html or families-ru.html offline. The simulator executes the selected Snappy adapter and tests a 32-byte copy against an independent word-by-word reference. See comparison.csv and sites.csv for measurements. Files named extra- cover a separate suite and should not be added to the main results.

## Run

Use Node.js 26.15.0, no third-party packages. Run from an extracted copy in an isolated environment. These commands rewrite measurement files. Workload replay executes complete modules and should have a process timeout. The measured run used a 90-second timeout per replay process.

```sh
node infer.mjs --strict
node infer.mjs
node test-kernels.mjs --strict
node test-kernels.mjs
node demo.mjs
node replay.mjs
node replay.mjs --extra
node audit.mjs
node report.mjs
```

The first two commands repeat inference on the prior pool. Replay uses the compiled builds in linked/. To change discovery or code generation, rebuild between inference and testing as described in FAMILIES.md. The code was evaluated in the same SBCL image as the two preceding experiments.

## Standalone library

families.wasm imports one env.memory with at least one page. The 30 selected adapter functions use 20 distinct compiled kernel bodies. The duplicate occurrence in Snappy shares an adapter. See exports.tsv for signatures and writeback order. Each export follows the original extracted region's local ABI. Reuse outside the original context requires honoring its caller assumptions, data layout and termination conditions. A zero guard result selects the original region, which may trap or fail to terminate for invalid inputs. These exports are research artifacts.

```js
import fs from 'node:fs'
const memory = new WebAssembly.Memory({initial: 1})
const {instance} = await WebAssembly.instantiate(fs.readFileSync('families.wasm'), {env:{memory}})
const e = instance.exports
const args = [132,128,0,32]
console.log(e['s07.l28-guard'](...args))
console.log(e['s07.l28'](...args))
```

## Method

1. Keep the same seven starting donors and twelve target binaries, in order. Each prior signature is owned by its earliest occurrence. Search uses normalized typed code and opaque IDs. Names and package hashes are used in reports and workload verification. Library source was not consulted. The experiment reuses the prior corpus and the authors already knew the identities.
2. infer.mjs uses the stack-wasm normalized projection of 7,795 loop-containing regions. For a restricted single loop it derives linear updates, addresses, stop conditions, element widths and access order. It matches contiguous spans to earlier kernels. Generated code computes the trip count, maps pointers, adapts the count or endpoint and reconstructs each written local using its recurrence. Nonlinear and unsupported forms are skipped. The families and constraints are specified by the analyzer. It discovers implementations and derives arguments automatically.
3. The strict arm uses byte-copy kernels with disjoint spans. The order-aware arm additionally permits overlap when a donor preserves transfer width, direction and load/store order. It supports forward endpoint and reverse countdown kernels. The latter refinement followed inspection of the strict run. This is an exploratory comparison on the same samples. The check uses wide arithmetic, a positive trip count, address bounds, a 16 MiB span cap, supported counter ranges, and divisibility where required. Small pre-tested loops may have no work and run the original path. The fallback receives the original arguments and memory.
4. Independently, matching normalized bodies with exactly equal types, control, memory immediates and operations may differ in integer constants. Lift the differing constants into typed kernel parameters. Statically check that substituting the specialized arguments reconstructs the target tokens. No runtime guard is needed for this transformation. A separate 64-bit fill kernel lifts its stored value.
5. Overlay only non-overlapping substitutions adding static coverage. A new region may absorb fully contained baseline sites. Compare outputs and final memory lengths and SHA-256 hashes of clean, traced and shadow builds to the originals. The shadow executes original target operations after an accepted guard to measure original positions. Check its per-site acceptance, fallback, setup and work counts against the actual provider run. audit.mjs checks containment and unchanged sites, then subtracts previous coverage for each replaced range. No fallback or setup execution is credited. The denominator includes all 134,072 original instructions. Loop sites count regions whose loop opcode was entered. Iterations are measured on original target code.
6. Inside linked/, prior uses seven fixed donors, strict and family allow progressive admission. The earlier frozen and semantic controls are in baseline/. The growing family run used only seed donors for the incremental family sites. Accumulation still improves the underlying semantic plan. The static and dynamic gains of these two mechanisms overlap.

## Validation and costs

The primary run improved static coverage by 921 positions and reached coverage by 158. Analytics for the 122 main cases and 25 follow-ups remain separate. The 977 accepted main calls include 976 runtime-guarded calls and one statically specialized call. The other 55 calls executed the original code. Code size is the sum of clean rewritten target binaries and excludes unchanged external expression banks. It increased by 5,079 bytes. No runtime speed improvement was tested.

The tapped standalone harness challenges all 22 inferred transfer candidates with 1,200 inputs each. The reference has a 512-loop-entry budget. Of 26,400 inputs, 5,370 exceeded the budget and were skipped. All 21,030 completed comparisons agreed on outputs or trap status and full memory. Of these, 11,814 took the order-aware kernel path and 9,216 used fallback, including 3,695 traps. The 163 standalone demo checks exercise overlaps, short fills and partial writes on traps. Bounded tests provide evidence for these inputs and cannot prove equivalence over arbitrary memories or inputs.

This is a local experiment. Keep original provenance and license notices in baseline/. The bundle does not establish rights to redistribute third-party code.
