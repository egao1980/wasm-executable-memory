# Higher-level Wasm compositions and a contract-driven builder

Open system.html or system-ru.html offline. The interactive example runs two compiled Wasm requests, four applications and their generated Wasm tests. The original 12 masked libraries, input hashes, earlier results and notices are preserved in flat/. This is a local research bundle.

## Replay

Run these commands from an extracted copy in an isolated environment with Node.js 26.15.0. There are no additional packages. These commands overwrite measurements and the bilingual report. Use a process timeout when executing complete modules. The measured run used a 90-second timeout for each suite.

```sh
node replay.mjs
node replay.mjs --extra
node audit.mjs
node test.mjs
node harness/verify.mjs
node report.mjs
```

HIERARCHY.md reproduces analysis and linking with stack-wasm in the same SBCL image. harness/BUILD.md contains the request compiler, restricted symbolic checker and Wasm test generator. All compiled inputs and outputs are supplied. The build runs offline in Lisp. Node executes the workloads and checks. The prototype demonstrates a Wasm communication boundary for record contracts, implementations and tests. A generic application planner, persistent global store and production sandbox are design proposals.

## Procedure mining

Read the actual 497 bodies from flat/induced.wasm and check them against the prior typed models. Record the first step where each kernel was selected. Re-examine the seven starting libraries and earlier targets under those models. This can rediscover a composition in an older binary after the children have become available. A library is never counted as its own supporting example. The chronological arm admits a kernel only after the step where it was first exported. All code matching uses the earlier masked instruction data. Identities are already known from the preceding study.

Restrict child occurrences to straight-line bodies where the learned value relationships hold statically. Carry over address-wrap checks. Do not hoist a guard depending on a value already changed in the parent. Consider two ordered, non-overlapping children within one function with up to 12 intervening instructions and at most 30 intervening flat tokens. Type-check each enclosing region and preserve the local writeback ABI and stack result. Abstraction lifts literals and immutable inputs while preserving mutable dependencies and the child-call order. Each selected parent requires an earlier matching normalized program. Only bounded, direct, straight-line compositions were explored. The 497 kernels are the search vocabulary. Only 28 were needed for the selected chronological parents.

Select sites greedily by additional coverage, then intervening instructions and span size. A site must enclose fully any baseline region it replaces. Neutral pairs must group at least two previously covered sites. The final module calls compiled child bodies from a shared parent. Guards select original-region fallback. Independent hit and shadow runs check accepted and rejected calls per site. The hit run records actual child calls in order. The shadow counts unique positions in the original region, excluding setup and fallback. The audit checks containment, unchanged sites and displacement of already covered positions. witnesses.tsv records binary examples in all modules, including later examples for inspection. Consult the earlier column of exports.tsv or linked/NN/online-parents.tsv for eligible providers at the time of prediction.

## Controls

* auto repeats the previous flat measurement. rescan admits earlier kernels individually. The two agree on coverage.
* online adds parents supported by at least one earlier module. two requires at least two. Both retain the individual-kernel search.
* warmFlat and warm provide all 497 kernels from the start, first individually and then in compositions. This retrospective comparison is exposed to the evaluated corpus. Pair support must still come from an earlier module. Compare warm with warmFlat to isolate composition.
* The 122 main and 25 follow-up cases are reported separately. All original outputs and final memory hashes agreed in every arm. Counts are over original positions and the denominator includes unexecuted code. The clean linked binaries grew by 5,448 bytes in the online arm. No timings were used to claim optimization.

## Results and artifacts

comparison.csv and sites.csv cover the main suite. The extra- files report follow-ups. summary.json includes both. The 42 online templates occupy 78 sites using 70 distinct adapters. 24 sites and 15 distinct templates were reached. 464 original positions inside those sites ran and 428 were already covered. 109 of the 1,041 accepted parent calls were at the nine sites with positive incremental coverage. The 36 newly reached positions lie within the child regions. The extra coverage arose because a joint substitution could enclose previously matched spans that disallowed a partial replacement. It provides no evidence of discovering a new high-level algorithm.

compositions.wasm imports only env.memory. exports.tsv gives types, result writebacks, children and guard expressions. reference.wasm exports the original regions under identical names. These are low-level procedures requiring the correct ABI and memory context. test.mjs compares all 70 adapters on 256 inputs each, including edge addresses, aliases, random and uniform memory. All 17,920 comparisons agreed on return values or trap messages and all bytes of a 20-page memory. The tests do not establish general equivalence. The additional symbolic translation check in harness/ is limited to the demonstrated record contracts.
