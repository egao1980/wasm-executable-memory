# map3_planar_v1

Version 1 describes a total pointwise map from an interleaved triple of unsigned bytes to 1–4 byte planes. The only wire input to synthesis besides the memory snapshot is one Wasm module. The versioned export fixes the input domain, memory convention, frame conditions and rejection behavior. The function itself is a runnable postcondition. Result count and order define the number and order of planes.

## Syntax and semantics

Exactly one defined function and one export named map3_planar_v1. Three i32 parameters, one to four i32 results. No imported functions, memory, start, locals, tables, globals or effects. The compiler processes the validated flat WAT obtained from the Wasm decoder. Each result is a separate expression on the stack. In postfix notation each expression is an affine numerator followed by i32.const s and i32.shr_s, where 0 ≤ s ≤ 31. Numerators admit local.get, signed i32 constants, i32.add, i32.sub and i32.mul with at least one constant-valued operand. For example, this complete alternative request produces luma only.

```wat
(module
  (func (export "map3_planar_v1") (param i32 i32 i32) (result i32)
    local.get 0 i32.const 16839 i32.mul
    local.get 1 i32.const 33059 i32.mul i32.add
    local.get 2 i32.const 6420 i32.mul i32.add
    i32.const 1081344 i32.add i32.const 16 i32.shr_s))
```

At every intermediate step the exact affine form a*x + b*y + c*z + d is evaluated symbolically. Its minimum on the byte cube is d + 255 times the sum of negative coefficients. Its maximum uses the positive coefficients. Reject if either endpoint escapes signed i32. The final arithmetic shift is floor division by 2^s. Its output must be in [0,255]. This grammar intentionally excludes data-dependent branches, division, arbitrary calls, nonlinear kernels, and modular overflow.

## Synthesis and validation

1. Parse and validate both binaries. Search the catalog by function index, ignoring names and annotations. Retain pure three-i32 functions with one i32 result and a checked affine body.
2. Compare coefficient vectors under each permutation. Allow one signed constant correction to match the requested intercept. The shift is supplied by the contract. Require at least one match per plane. The planner cannot silently substitute the spec body.
3. Choose deterministically with stack-logic. Deduplicate and link selected function bodies in ascending index order. Generate loads, argument routing, bias correction, shift, stores, loop and guard. Emit the executable test separately.
4. Decode the emitted app again. Check imports, exports, function signatures and the complete loop skeleton. Recover donor bodies by structural comparison with the original binary. Read back local.get indices, calls, bias and shift. Recompute each function's effect after substitution, require the exact requested numerator and shift, and account for every donor. The .proof.sexp files summarize the reconstructed witnesses. They are reports. The checker recomputes the witnesses from the binaries.

## Frame contract

The app's only import is env.memory, private unshared wasm32 linear memory with at least one page. Its only export is run(src, dst, count) → i32. Interpret all three arguments as unsigned 32-bit integers. For n pixels, p results and memory length L in bytes, let S = src + 3n and D = dst + pn using mathematical integers. Accept iff S ≤ L, D ≤ L and (S ≤ dst or D ≤ src). Empty buffers accept pointers through L. On refusal return 0 with no writes. On acceptance return 1 and preserve all bytes outside [dst,D). For each 0 ≤ i < n and 0 ≤ k < p the final byte at dst + kn + i equals component k of the request on the three initial bytes at src + 3i. No scratch space is needed.

## Why the loop is safe under these assumptions

* The checked prefix calculates both ends and the memory size in i64. The largest possible intermediate is less than 2^35. It rejects offending spans before any access. Zero count exits successfully without entering the body.
* At loop entry index i starts at 0. As an invariant, completed positions 0 through i−1 in each plane hold their specified values, and every other byte retains its initial value. The input is disjoint from every output span. Thus all three loads read original bytes.
* Source addresses are at most S−1. Output addresses are at most D−1. Both are strictly below 2^32 even when an end equals 2^32. All intermediate address terms are nonnegative and bounded by the final address. The generated i32 addressing cannot wrap. Distinct (plane,index) pairs have distinct destinations.
* The read-back equality of the substituted affine functions and shifts establishes each output byte. One iteration establishes the invariant for i+1. Since 3n ≤ L ≤ 2^32, incrementing i cannot overflow. The remaining count decreases by one until i = n. The loop terminates assuming uninterrupted execution.

The trusted base includes the Wasm decoder and validator, integer semantics, affine checker and the shared code templates for the prefix, plane addresses and tail. The loop argument above is by inspection of that schema. There is no independent mechanized proof of the schema or the compiler. No concurrent mutation or resource interruption is assumed. This checker is for the accepted subset and local fixtures.

## Independent execution

The generated test module imports env.memory, spec.map3_planar_v1 and app.run. Its check() executes 256 slabs, one for each leading byte. Within each slab it populates all 65,536 pairs of remaining bytes. It compares each stored output to the actual multi-value result of the original contract. Success returns −1, refusal returns −2 and any mismatch returns the first packed input as 0xRRGGBB. The test needs at least 3+p pages. The exhaustive result covers the value domain at fixed addresses. Separate boundary tests and the invariant address variations in the frame layout.
