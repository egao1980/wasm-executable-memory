# Verifying Wasm replacements with counterexamples

[Русский](README.ru.md) · [Captured run](demo-output.txt) · [Verifier](https://github.com/egao1980/wasm-analysis-tools/blob/fca5bd5ddee3e8b6ef9f2e4c2f4b97d6a648e1c6/verify.lisp) · [Reusable regression inputs](counterexamples.json) · [Results](results.csv)

The previous interface discovery run accepted 826 ordered pairs after ordinary probes and a sweep of all uniform unsigned 16-bit inputs. Some functions still disagreed on a single 32-bit value. This experiment compares the actual query binary with a generated adapter calling a different binary.

| Result | Pairs |
|---|---:|
| Equivalent under the memory contract | 756 |
| Different, confirmed by running both sides in Wasm | 70 |
| Unknown or mislabeled | 0 |

The 70 failures involve five rare inputs. In one example, `u029-u131`, setting the first argument to **95,978,571** and the others to zero changed the fourth result from −1,360,104,088 to −1,360,104,087. All 257 previous tests missed it.

## Run it

The [public toolkit](https://github.com/egao1980/wasm-analysis-tools) is pinned as the tools submodule. Run `git submodule update --init tools` from this directory once. With Node.js, run `node replay.mjs --saved` in this directory. The demo compares native WebAssembly return values and all 131,072 memory bytes, then repeats each counterexample with movable buffers shifted by 37 bytes. It also tries each previously found word as a uniform input on later pairs. In corpus order, **65 of 70** failures can be detected using earlier witnesses. This is a replay measurement. Both SAT backends were still run on every pair.

For the full run install cl-repo, SBCL and Node.js. The first dependency restore may need network access.

```sh
(cd tools && cl-repo test wasm-pair-check)
sh reproduce.sh
```

[prepare.mjs](https://github.com/egao1980/wasm-analysis-tools/blob/fca5bd5ddee3e8b6ef9f2e4c2f4b97d6a648e1c6/prepare.mjs) unpacks [the frozen synthetic corpus](corpus.json) into work/ and writes the jobs. [run.lisp](https://github.com/egao1980/wasm-analysis-tools/blob/fca5bd5ddee3e8b6ef9f2e4c2f4b97d6a648e1c6/run.lisp) saves verdicts, DIMACS files and DRAT certificates there, then reloads and checks the certificates. [replay.mjs](replay.mjs) saves sparse input words and concrete failures. Only the last step, [audit.mjs](audit.mjs), reads [expected.csv](expected.csv). No trigger table is supplied to the verifier. The optional [extractor](extract.mjs) rebuilds the corpus and scoring labels from the previous interface discovery run. The checked-in corpus is sufficient for replay.

## Reuse the verifier

Load the ASDF system `wasm-pair-check` from the separate toolkit. The three pathnames below identify an indirect query, a packed donor and the generated adapter, respectively. The call works from this directory after preparation.

```lisp
(wasm-pair-check:verify-pair
 #p"work/u159.wasm" #p"work/u196.wasm" #p"work/u159-u196.wasm"
 :roots '(0) :links '((0 8 1)) :proof-path #p"work/example")
```

The result is a list containing the status, CNF variable count, clause count and nonzero input words. Root positions are zero-based argument indices in exposed order. Region numbers follow their order in the root list. A link (0 8 1) says that bytes 8–11 of region 0 contain the base of region 1. The flip options describe the harness reversal for identically typed arguments. A direct call signals an error on unsupported operations. Batch execution records these as unknown, and the audit fails on unknowns.

## What the proof covers

1. [Symbolic execution](https://github.com/egao1980/wasm-analysis-tools/blob/fca5bd5ddee3e8b6ef9f2e4c2f4b97d6a648e1c6/symbolic.lisp) reads and validates the actual Wasm with wasm-protocol. It follows the adapter's import into the donor. The comparison includes every returned word and the union of caller memory locations touched by either execution. Untouched bytes remain unchanged. The verifier tracks the full-page snapshot, restoration and clearing explicitly.
2. [Bit-vector comparison](https://github.com/egao1980/wasm-analysis-tools/blob/fca5bd5ddee3e8b6ef9f2e4c2f4b97d6a648e1c6/bit-vectors.lisp) asks whether **any** observable bit could differ. After marshalling and memory normalization, the valid pairs have structurally identical expressions. The verifier represents the same bit on both sides with one arbitrary Boolean. A mismatch requires it to be both true and false. For a shared expression compared with itself XOR a flag, the flag alone decides inequality. Residual arithmetic and comparisons are translated to Boolean gates. The Rove controls also exercise differing circuits and invalid memory assumptions.
3. Both sat-backend-cdcl and sat-backend-dpll must agree. sat-protocol/conformance checks CDCL models and refutations. The saved DRAT evidence certifies the reduced CNF. The Wasm reader, symbolic semantics, memory assumptions, simplification and CNF translation are trusted. This is a conditional symbolic proof with a checked SAT step. It is not an independently machine-checked proof of the Wasm semantics.

The benchmark has 18 small integer computations in seven accessible representations and five additional near-matches. Ordered pairs share implementations. These results do not establish a success rate for arbitrary libraries.

**Memory contract.** Use a single call, one two-page memory, a clear reserved second page, distinct non-overlapping 1,024-byte regions wholly within page one and valid declared pointer links. Four-byte accesses have aligned relative offsets. Bases may be unaligned. An absolute-address interface uses fixed locations instead. During donor execution, every temporary read must follow a store to that word. The supported subset is straight-line i32 operations, selected i64 packing operations, word loads and stores, one donor call and the measured bulk-memory sequence. Host effects, loops, overlapping buffers and arbitrary control flow are outside the claim. Use trusted fixtures only.
