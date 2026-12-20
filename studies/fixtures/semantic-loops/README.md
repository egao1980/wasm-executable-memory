# Semantic loop recognition in WebAssembly

Open semantic.html offline in English or use the RU switch. The report includes two runnable pairs. The corpus, introduction order, pre-existing expression bank and JavaScript workloads come from the previous 12-library experiment. No source files from the libraries are used for recognition. Labels were already known from the earlier experiment. Matching runs on masked code, with original exports and data restored for workload execution.

## Repeat with Node.js

From this directory with Node.js 26.15.0, no package installation needed, run the commands below. The checks rewrite measurement files. Use a fresh copy. Run only the supplied corpus in an isolated environment. The loop budget applies to discovery. The workload harness runs complete modules and should have a process timeout.

```sh
node semantic.mjs
node replay.mjs
node replay.mjs --extra
node audit.mjs
node test-duos.mjs
```

The first command repeats search on the supplied extractions. The next two compare the supplied linked binaries with the originals. Changing the accepted set requires relinking between search and replay. See ANALYZER.md and SEMANTIC.md for the full SBCL rebuild with the public stack-wasm API. The report is a fixed snapshot. The compiled donors and targets, per-site traces, inputs and checks are included.

## What changed

* Seven initial binaries supply 6,480 unique typed regions with loops. The next twelve add 1,315 in order. The first occurrence owns each normalized signature. Only earlier donors are eligible. Static extraction considers closed folded subtrees and spans of up to four statements, 6 to 220 operations and up to ten referenced locals. It excludes external calls, escaping branches, global accesses and bulk memory operations from semantic search.
* The collector runs 11 uniform input probes with a loop budget of 12. It groups by input types, stack result, status, returned state and byte effects. It tests permutations for up to five locals, then uses identity only. Of 8,757 candidate pairs, 41 agree on the discovery sample with at least eight normal results and three normal multi-iteration runs, with observed reads and writes where applicable. The sample uses 344 + 8 × arity inputs. A joint budget exhaustion is inconclusive.
* A separate set of 768 + 28 × arity inputs per pair targets boundaries, aliases, large and small values and three further memory patterns. We compare successful byte read and write sets and final bytes, including partial effects on a trap and at the challenge budget. Status must agree. Normal completion also requires equal stack values and post-state of all locals under the mapping. At least one challenge must finish after multiple iterations. The 36 survivors have 16,708 normal challenge completions including 9,338 multi-iteration cases, 7,321 paired traps and 7,735 inconclusive paired cutoffs. Five pairs failed on partial effects. See validation.json for counterexamples.
* This is bounded testing. Read/write order, multiplicity, exact trap reason, NaN payloads and arbitrary larger memories are not established. Neither termination nor general equivalence is proved. All memories are private to a single instance. Selected helpers are specialized copies of earlier Wasm bodies linked into a caller, with caller-local writeback and shared access to that caller's linear memory. This tests executable reuse. It gives no speed or binary-size guarantee.
* The linker selects large regions first, rejects partial overlaps and requires positive net coverage. It may subsume smaller existing replacements. The 36 pairs cover 29 distinct target signatures, from which 15 distinct helpers were selected at 18 sites in the growing run. All new bodies were read back and checked. See sites.csv for each parent function, token interval, provider, gross and net coverage.
* Each workload checks outputs plus final length and SHA-256 of every observed memory. Replay checks counts per site for both the real providers and a traced copy of the target. The latter measures original positions. Setup is excluded. Static coverage includes structural delimiters. Reached coverage uses the prior convention of excluding else and end inside procedures and counting a reached straight-line expression in full. These counts use 134,072 original instructions as a common denominator. Per-call state inside a complete workload is not exhaustively compared.

## Reading the files

* comparison.csv and summary.json give main results, with the independent 25-case follow-up in extra.json. Do not add the two suites. comparison.json is the previous baseline. rerun.json includes each new measurement and the prefix controls. audit.mjs checks that no previously covered interval was lost and checks the last three targets against nine earlier checkpoints.
* The seed and learned builds are structural controls. The frozen and semantic builds add behavioral matching with seven fixed providers or with incremental admission, respectively. The p1 through p9 and c1 through c9 files replay the last three targets with successive prior prefixes. The -hits builds count calls. The -shadow builds recover original positions at semantic sites. TSV references use provider:target for a semantic substitution.
* pool/ holds regular and instrumented Wasm modules and a typed index per module. seed/ holds the initial binaries. bank/ and catalogs/ are the earlier structural libraries. The seed labels resize, photon, A, B, C, D and E correspond to resize, Photon, JPEG, Zstandard, WebP, Brotli and LZ4. The s01 through s12 names follow mapping.json. See notices/ for the target package notices. This is a local research bundle and no licensing clearance for redistribution is implied.
* duos.wasm imports env.memory. The copy routines use arguments (count, destination, scratch, source). The two rejected fill routines use (destination, i64 pattern, count). test-duos.mjs checks all 42 input settings without a browser.
