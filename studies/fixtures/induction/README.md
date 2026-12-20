# Automatic family induction from Wasm

Open induction.html or induction-ru.html offline. The interactive H3 example uses the real generated Wasm adapter and its entry guard. CSV files show the per-library and per-site data. The prior/ folder is an unchanged snapshot of the previous experiment.

## Reproduce

Use an isolated copy and Node.js 26.15.0. No packages are required. These commands rewrite measurement files. Replay executes complete modules. The measured run used a 90-second process timeout per suite.

```sh
node test.mjs
node replay.mjs
node replay.mjs --extra
node audit.mjs
node report.mjs
```

The supplied binaries permit direct replay. INDUCTION.md gives the full live SBCL transcript for the analyzer, linker and Wasm writer, including the earlier steps to restore the experiment. Use the same paths relative to the extracted bundle. The overlay enters after the previous matcher. The only arm disables predefined family matches while retaining its earlier structural and behavioral baselines.

## What the analyzer learned

The protocol, instruction grammar and hypothesis language are given. No domain names or operation-specific family labels guide induction. Every candidate is a typed region extracted by the previous binary-only scanner. It considers closed subtrees and short statement spans, 6 to 220 operations, up to ten caller locals. It excludes external calls and transfers escaping the region. The search is restricted to matching typed operation and control order. It cannot synthesize arbitrary algorithms.

1. Index 121,150 eligible regions from the original set of 122,603 normalized candidates. Each distinct candidate belongs to the first binary in which it appeared. The index spans seven starting modules and twelve masked targets. Repeated exact appearances do not create new training examples. Only samples from earlier binaries may enter the model for a target. The module identities and workloads are known from the previous experiment.
2. Canonicalize written locals by writeback position. Read-only inputs and integer literals become typed operands. Direct effective addresses may absorb memory offsets. Alignment hints have no bearing on ordinary scalar accesses. Keep up to 36 operands. Group by operation skeleton, mutable types and return signature. Require two prior libraries and at least two different operand vectors. No labels are supplied to tell the analyzer what a group does.
3. Learn constant columns, independent parameters and repeated operands related by a fixed modular difference. Fixed columns and relationships are checked statically when possible. Emit a dynamic equality test otherwise. The compiler also derives an unsigned overflow check when folding an offset into a runtime address. Those arithmetic guards have a separate origin from the empirical relationships. Checks run before the first memory effect. On a failed check the adapter executes the original region. Ordinary Wasm accesses retain their own bounds checks.
4. Greedily select longer matches with positive net static gains. An existing site may only be wholly enclosed or left intact. Link earlier inferred bodies into the caller's memory. Separate clean, traced and shadow runs check outputs, final memory hashes and per-site counts. The shadow executes the original region under the same guards. Setup and rejected calls receive no dynamic credit. Each reached original position counts once. The audit subtracts displaced old sites. Static coverage includes conditional replacements. The 134,072-instruction denominator includes code that did not execute.
5. Re-read the selected emitted adapters and kernels with stack-wasm and compare their instructions with the generated forms. Export the distinct bindings to induced.wasm and their original bodies to reference.wasm. The stand-alone module imports only env.memory. Its 951 adapters use 497 distinct compiled bodies. An adapter name is the target prefix followed by the local model identifier. See exports.tsv for parameters, result order, guard and training sources. A corresponding -guard export is present for dynamic conditions. Call only with appropriate memory layout and trusted inputs. Arbitrary inputs may trap or fail to terminate.

## Comparisons

* family reruns the previous parameterized baseline. The previous seven providers and all earlier targets remain available in the growing runs.
* loops permits new substitutions only where the region contains a loop.
* seeded freezes the induction layer at the seven initial providers. Earlier baseline stages still grow.
* literal extends the previous integer-literal matcher to the larger search space, requiring one earlier exact opcode template.
* free uses the same family support requirement, with separate arguments for each immutable occurrence. It retains address overflow protection.
* auto learns fixed and related arguments. It adds 2,374 reached positions over family and 956 over literal. Earlier targets contribute 46 beyond seeded. These controlled comparisons overlap and must not be summed.
* only adds induction directly to the prior semantic baseline. It removes the predefined family substitutions. This gives 8,537 reached positions and 17 entered loop sites. The combined auto run reaches 8,618 positions and 25 loop sites.

## Evidence

The 122 main cases and 25 separate follow-ups compare all runs with the original outputs and final linear-memory lengths and hashes. The suites overlap. The separate adapter check uses 66 inputs per adapter, including targeted argument patterns to exercise previously missed paths. It compares return values or Wasm trap messages and the entire 20-page memory after each call. All 62,766 comparisons matched, including 14,343 traps. Every adapter completed normally on the generated kernel path at least once. Inputs for the two extracted loops keep their counters bounded.

The 381,770 calls to newly induced bodies are heavily concentrated in QR generation. They include 65 calls that satisfied inferred runtime value relations. Another 167 fell back. The remaining accepted calls used static matching or address checks. Counting all of these as successful learned equality predictions would overstate generalization. The 497 compiled bodies may represent small code fragments. This is a coverage experiment, with no general proof of correctness or timing claim. See prior/baseline/notices for package provenance. This is a local research bundle.
