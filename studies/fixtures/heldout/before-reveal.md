# D — pre-reveal assessment

My prediction is a Brotli compression implementation, likely with encoder code and possibly a Rust/Wasm build. I have high confidence in the format, less confidence in the build language. I am not predicting a specific package name or version. This is an interpretation of numerical evidence. The matcher has no library-name classifier.

The strongest indications are the combination of 122,784 (15 occurrences, a plausible built-in dictionary size), 704 (126 occurrences, consistent with a command alphabet), 0x1e35a7bd (64 times, often with a shift or mask), length and distance logic and very little floating-point arithmetic. The multiplier alone is ambiguous, since the earlier WebP sample used it too. No package information, export or import names, data segments with content or custom sections were present during analysis.

The frozen bank came from the previous experiments. No D expressions were added. The hash of bank.sha256 is 806ff876646211c89b93a4ab50fea012e03f5da415bb7f2699848d8881c7eabf.

| Scope | Distinct keys in plan | Outermost sites | Functions touched | Instructions in original expressions |
|---|---:|---:|---:|---:|
| All eligible arithmetic in D | 871 | 2,803 | 475 | 16,401 |
| Exact matches, at least two operations | 275 | 1,437 | 336 | 7,623 |
| Exact matches, at least three operations | 61 | 190 | 82 | 1,339 |
| Previously selected helpers, at least two operations | 5 | 6 | 5 | 42 |

Each row independently retains only outermost occurrences. Before resolving nesting there are 1,263 distinct keys in D and 306 known keys, including 237 with just two arithmetic operations. The scanner includes simple arithmetic, address and length calculations, not arbitrary control flow. All 1,564 raw occurrences of the 306 known keys matched their stored exports on 4,096 cases each. The 59 additional shapes with similar numerical behavior are not counted as reusable. There are two leaf function body matches against this bank, a shift-count calculation and a no-op.

D has 944 defined functions and 181,148 disassembled instructions including end markers, excluding local declarations. The 7,623 matched instructions include argument reads and constants. They do not imply those instructions will all disappear. The repeatable metric is static containment. No claim of complete format recovery, better performance or reduced binary size. The next test is to rebind imports to unchanged bank modules and compare behavior with the unmasked original.
