# Common Lisp and V8 on the same Wasm

[Русский](README.ru.md) · [27 study results](summary.tsv) · [Complete verifier trials](workloads.tsv) · [Lisp calls](lisp.tsv) · [V8 calls](v8.tsv)

A Common Lisp runner staged and checked all 27 studies. All **11,536 expected file digests** matched the original manifests, including repeated stages. Four studies run entirely without Node. The other 23 still call JavaScript for some combination of generation, linking, scoring, verification or browser demos.

## What ran in both engines

We recorded a bounded sample from the original V8 workloads. The Lisp harness ran **1,241 of 1,241** calls without JavaScript. All outcomes agreed, including 78 traps and 437 calls that changed visible memory. This establishes agreement on the recorded inputs only.

| Timed workload | Pairs | V8 median | Lisp median | Median paired time ratio |
|---|---:|---:|---:|---:|
| Invoke with no reset | 723 | 12.07 ns | 963.87 ns | 80.77× |
| Restore memory and invoke | 410 | 2.067 µs | 23.053 µs | 7.50× |
| Combined sample | 1,133 | 16.48 ns | 1.529 µs | 66.89× |

Each ratio is the median of per-case Lisp time divided by V8 time. Dividing the two column medians gives a different statistic. Memory copies take a larger share of the second workload. The combined row weights each sampled call equally, independent of call frequency in an application.

### Complete verifiers

All four native implementations passed the same checks as their original drivers. Times are medians of three trials in seconds. They include module loading, execution and assertions. They exclude process startup, toolkit setup, synthesis and artifact generation.

| Verifier | Checks | V8 s | Lisp s | Ratio |
|---|---|---:|---:|---:|
| Pixel reuse | 65,538 inputs | 0.027 | 1.258 | 47.2× |
| Resize | 221,310 comparisons | 0.083 | 2.734 | 33.0× |
| Blind | 1,818,624 site checks | 0.287 | 4.390 | 15.3× |
| Learned embeddings | 370,176 calls | 0.125 | 0.891 | 7.1× |

The blind discovery pass also regenerated the exact 301 candidate rows, including 92 survivors. It did this before reading the identity mapping. The verifier then checked 222 sites. The table covers verification only. The pixel verifier also scans linear memory and tests bounds traps. Resize checks include float bit patterns, signed zero and a formula oracle. The embedding audit includes 488 expected traps and uses the frozen inputs.

## How to repeat

Run these commands from the repository root with a new absolute work path. Dependencies are listed in the [study guide](../studies/README.md). Use trusted data and plans. They can execute local commands and Wasm without a timeout.

```sh
git submodule update --init --recursive
work=$(mktemp -d)

# Four complete studies using Common Lisp only.
sh engines/run.sh replay "$work/native" wasm-reuse resize-discovery blind-study learned-embeddings

# Full study reproduction in Common Lisp with historical command fallbacks.
sh engines/run.sh replay "$work/all"

# Record the V8 baseline, then run both engines on those calls.
sh engines/run.sh record "$work"
(cd "$work/cases" && shasum -a 256 -c "$OLDPWD/engines/cases.sha256")
sh engines/run.sh check "$work"
sh engines/run.sh compare "$work"

# Separate full verifier trial. Use fresh output paths.
(cd verification/tools && cl-repo run -- sbcl --no-userinit --no-sysinit \
  --script ../../engines/workloads.lisp "$work/reference" "$work/workloads.tsv")
```

Append one or more study IDs to any `run.sh` command to select a subset. For an existing case archive unpacked under `$work/cases/`, only `check` is required for offline Lisp verification. No model endpoint, source download or Node process is needed for that step once the Lisp packages are installed. The [case checksums](cases.sha256) pin the generated case manifests. Each entry includes digests of the module and both memory images when present. Artifact binaries stay with the local run.

## Measurement details

* SBCL 2.6.11 on macOS arm64, wasm-backend-lisp 0.10.0, wasm-protocol 0.18.0, Node 26.15.0 with V8 14.6.202.34-node.58. Both engines ran sequentially on the same machine. Results vary with the machine and load.
* The [recorder](../verification/tools/capture.mjs) samples the first four calls from each of up to eight eligible instances per driver process. A populated log suppresses subsequent processes with the same script basename within that study. Restricted workers keep their original permissions. Calls involving unsupported imports or multiple visible memories are outside this sample. First calls overrepresent initialization, small arguments and short routines. Repeated cases count separately.
* Fresh-instance V8 replay initially missed 24 outcomes. Allowing growth to the recorded final size fixed 15. Replaying one to three preceding calls restored private state in the remaining nine. Both engines then checked the same arguments, return tuples, trap status and all bytes of the captured memory. NaNs compare by class. The harness does not compare trap messages or unexported state directly.
* Each timed case uses adaptive doubling to 5 ms or 1,048,576 iterations, then five batches. Timing includes the host call boundary and return conversion. Snapshot checking, hashing and module construction run outside those batches. The final result and memory are checked again. Traps, growth, private-state reconstruction and cases that failed repeatability checks account for the 108 untimed cases. The timings are for individual calls and complete verifiers. They cannot be extrapolated to total synthesis time.
* The raw TSV files contain study, zero-based case index, driver, export, outcome category, repetitions per batch and median ns per call. A zero repetition count marks a correctness-only case. [compare.lisp](compare.lisp) checks row alignment before summarizing.

Keep the interpreter for inspectable execution and reference checks. For throughput, the highest-value next measurement is how much time a typed batch API could save on small calls, separately from interpreter time inside long loops.
