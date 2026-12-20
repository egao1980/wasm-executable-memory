# Twelve-library executable memory trial

Open **curve.html** offline in English or Russian. Switch between bank size, cumulative recognition gains and cumulative gains in exercised sites. Choose a step to see the paired counts. The QR example executes three actual Wasm builds on the same string. The checkpoint slider compares the last three libraries against the first zero to nine additions.

## Result

The original bank had 7,222 distinct typed scalar expressions. After 12 independently selected samples it had 8,092 (+870, or 12.05%). Four samples gained recognition relative to the fixed bank. In the primary workload, all additional executed sites came from one library, QR generation. Changing the workload later exposed two more transfers. These observations do not show a stable compounding rate.

| Pooled primary measure | Original bank | Growing bank |
|---|---:|---:|
| Matched forms summed over libraries | 723 / 1,629 | 759 / 1,629 |
| Matched forms with at least three operators | 166 | 185 |
| Static sites rewritten | 1,534 | 1,572 |
| Instructions in those sites | 8,630 | 8,906 |
| Share of 134,072 instructions | 6.44% | 6.64% |
| Sites reached during workload calls | 372 | 390 |
| Instructions in those reached sites | 2,033 | 2,150 |
| Calls to stored helpers during workloads | 4,215,466 | 5,294,765 |

A matched form is distinct within one library. The same form in two targets contributes twice to the numerator and denominator. The bank size deduplicates across all libraries. Static instruction counts include reads of local variables, constants and operators, with nested matches counted once. The denominator includes Wasm end markers and excludes local declarations. A reached site contributes its original instruction count once, independent of how often it executed. Calls report frequency, not saved work. No timing, size saving or universal equivalence claim is implied.

## Transfers

- 01 → 04, Levenshtein → QR. The bank supplied 24 more forms, including 12 with at least three operators. Thirteen newly imported helpers ran at 18 sites inside the main calls. Of their 1,079,299 invocations, 1,002,340 occurred at sites also used during setup. Setup itself added another 71,408 calls to these new providers, excluded from the main totals. This pattern suggests shared runtime work such as allocation and bit manipulation. No evidence that QR construction uses the edit-distance algorithm.
- 05 → 08, Markdown → text diff. One additional form at two sites. Neither the primary nor the follow-up inputs reached it.
- 08 → 09, text diff → Mandelbrot. Ten additional forms. Larger renders in the follow-up exercised two helpers six times.
- 09 → 12, Mandelbrot → H3. One additional five-instruction expression. H3 string formatting in the follow-up invoked it 112 times. The calculation is (x + 8) − y in i32 arithmetic. It establishes reuse of an expression, not fractal logic inside H3.

A provider is the earliest stored instance of a matching expression. This identifies how the harness sourced the code. It cannot establish common source ancestry. With only one order, a small convenience sample and hand-built host workloads, generalization to other domains is uncertain.

## Experimental controls

A separate selector chose 12 distinct registry packages from different domains. The analyzer received numbered binaries without names, exports, start, custom sections, nonempty import strings or data contents. No package source or wrapper was consulted. Each masked target was evaluated against the seed and only its predecessors. Score and plans were locked before admitting each catalog. Earlier helpers keep priority. At the end, before the selector revealed the mapping, the final three targets were separately scored at each earlier prefix of length 0–9. None of those three targets ever entered a panel checkpoint.

The panel's matched instruction count stayed at 2,480 through step 8, then rose to 2,485. The primary workloads exercised 56 replacement sites at every checkpoint. The post-hoc H3 formatting workload first gained a site at step 9. The series-wide cumulative plots only sum paired gains and therefore cannot decline. The fixed panel is the better control for library difficulty.

One timing discrepancy affected the input encoding. The first score used a provisional masked wasm-sort file before the selector finished restoring the original byte encoding. Decoded WAT was identical. The original pre-reveal chain is retained in initial/ and pre-reveal.sha256. Steps 10–12 were replayed from snapshot 9 using the corrected binary. The blind JSON, TSVs, probe and expression modules, statistics and panel scores were identical. All final masked inputs preserve the exact original Code section. The replay has its own checksum chain.

## Workloads and limitations

Each primary case executed on the original, fixed and growing builds plus instrumented twins. The panel additionally used clean and instrumented versions at each prefix. All compared outputs matched. The 122 primary cases cover string distances, Base64, complex FFTs, QR matrices, Markdown HTML, QOI raw pixels, Snappy round trips, text diff JSON, Mandelbrot pixel buffers, sorting, factorials and H3 cells. The harness compares returned values or copied buffers and separately records setup and calls made inside the selected API invocations. Internal runtime work can still occur inside those invocations. A test case may contain multiple calls.

Inputs were chosen after reveal to exercise the inferred ABI. During adaptation the original Levenshtein binary returned zero for the ordered pair abc, ab through the direct ABI. The scored prefix test puts the shorter input first. Its wrapper conventions are unknown. The tests establish agreement for the listed cases and do not certify library correctness. The primary suite was frozen before an explicitly targeted set of 25 additional cases on four modules. Those checks and their counters are in followup.json. They are excluded from primary totals.

## Reproduction

Run from this directory with Node.js, WABT and wasm-tools available. Node 26.15.0 was used. No npm install or network access is needed. The checksum manifest covers the shipped files. The remaining commands verify the code sections, rerun the exact probes in order, run the clean and instrumented builds, cross-check both hash chains and regenerate the CSV.

```sh
shasum -a 256 -c package.sha256
node integrity.mjs
for n in 01 02 03 04 05 06 07 08 09 10 11 12; do node score.mjs "$n" || exit 1; done
node verify.mjs
node followup.mjs
node audit.mjs
```

See ANALYZER.md for the full Common Lisp analysis and linking transcript. The standalone score script replays 512 deterministic inputs per exact occurrence (1,014,784 comparisons) against both the typed expression and the probe using the original local numbering. Isolated probes do not count as production calls. All shipped Wasm modules were also validated with wasm-tools. The analyzer selects exact typed trees with up to three local inputs and at least two scalar operators. It excludes loads and stores, mutable locals, control flow, calls, integer division and potentially trapping numeric conversions. It preserves types, constants and operand order. It makes no inference that differently optimized forms are universally equivalent.

- curve.csv gives the per-library totals. results.json contains the complete paired and checkpoint data. primary.sha256 pins the primary workload and call counters.
- Each numbered directory contains the masked input, original and stripped module, separate expression catalogs and probes, blind plans, linked builds, per-site TSVs and call counts. p1–p9 are panel snapshots. Suffix -hits denotes instrumentation.
- bank/ holds the public Wasm exports for reuse. The 12 new provider catalogs are s01 through s12. Load baseline files first and deduplicate by typed expression key, retaining the earliest entry. The full exports include duplicates.
- mapping.json identifies packages, hashes, archive locations and licenses. notices/ contains supplied notices and the prior bank provenance, including mapping.json for Brotli, lz4.json and previous-inputs.json. The seed also includes @jsquash/resize 2.1.1, @silvia-odwyer/photon 0.3.3 and a synthetic clamp8 example. The masking, expression extraction, linking and instrumentation are experimental modifications. Packages 04 and 11 lacked standalone license files and have registry metadata instead. The upstream H3, WebP and Zstandard notices may postdate the builds. The earlier Zstandard wrapper declared MIT without a separate license file. Review licensing and attribution before redistribution.
