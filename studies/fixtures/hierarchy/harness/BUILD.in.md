# Wasm request to executable

Use the existing SBCL image after following ../HIERARCHY.md, or start with wasm-backend-lisp loaded and the public stack-wasm helper functions fields-of, mod-fields, mem-attr and emit-module from the earlier transcripts. Set *h-home* to the absolute path of the hierarchy/ directory ending in a slash. Evaluate the blocks in order in CL-USER. This is an experiment with a restricted compiler and checker, not a general Wasm runtime. Use only the supplied modules.

## 1. Define two requests and find implementations by effects

A record_v1 request returns six triples (byte offset, input number, literal). Input 0 selects the literal. Inputs 1 through 4 name payload words. Parameter 0 of run is the address. The two requests change the words at offsets 0 and 36. Sizes, tags and layout are demonstration choices. Only the contract and compiled Wasm are needed for lookup. The search expands direct calls in the binary, with a bounded depth and a whitelist of recognized instructions. It ignores unsupported candidates. A match must write exactly the six words in the requested order with the right inputs or literals.

```lisp
(defparameter *demo-home* (merge-pathnames "harness/" *h-home*))
@@include(pipelines/hierarchy/demo-wish.md)@@(demo-wish "request" 2 0)
(demo-wish "other-request" 1 2)
(list (demo-find (demo-spec "request")) (demo-find (demo-spec "other-request")))
```

## 2. Link and specialize

The build chooses the lexicographically first verified candidate. The linked variant copies its transitive direct-call closure and relocates call indices. The compact variant emits the verified store sequence. Both receive the same checked entry point.

```lisp
@@include(pipelines/hierarchy/demo-wrapper.md)@@(demo-twice)
```

## 3. Generate executable test modules from the requests

```lisp
@@include(pipelines/hierarchy/demo-tests.md)@@(list (demo-tests "request" "tests") (demo-tests "other-request" "other-tests")
      (handler-case (demo-verify "other-request" "compact") (error () :wrong-contract-rejected)))
```

Run `node harness/verify.mjs` from the bundle root. The Node host instantiates each app with a one-page private memory. The Wasm tests assume exactly one page for the last-valid-address check. The host also generates 256 cases per app, checks return codes, compares every byte, crosses the test contracts as negative controls and compares both build copies.

## Scope of the equivalence argument

The trusted basis is the Wasm validator, decoder, restricted instruction expansion, fixed wrapper schema and ordinary Wasm integer and linear-memory semantics. For these four generated binaries, the checker reads the output back, checks the wrapper instruction sequence, and symbolically substitutes inputs through the call graph. All accepted addresses have the form base plus a nonnegative constant with no possible i32 wrap on the admitted range. All stored values are input words or constants. The analyzer checks equality of ordered effects with the request. The adapter's internal guard is a conjunction of unsigned upper bounds implied by the enclosing span check, so the admitted branch suffices.

The wrapper compares the zero-extended pointer plus 40 with memory size in bytes using i64 arithmetic. If the entire record fits, the six writes are in bounds and run returns 1. Otherwise the rejection path returns 0 before any write. Unwritten bytes remain unchanged. Assumptions include ordinary private wasm32 memory, no concurrent modification, no resource interruption, no start function and no host callbacks. The application and request interfaces are fixed by this demonstrator. The request schema and allowed modules are trusted fixtures. This limited translation check provides no general formal proof, no claim of source intent, and no guarantee of equivalence for arbitrary untrusted modules. The compact binary is smaller. Runtime speed was not measured.
