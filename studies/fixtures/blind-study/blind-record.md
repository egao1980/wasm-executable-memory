# Blind record before the key is opened

Only A.wasm, B.wasm and C.wasm from the anonymized inbox and the computations derived from those files were used. No package key, symbol names, export names, host names, custom sections or data bytes were supplied to the analyzer. These are my predictions from the numerical evidence, distinct from the automatic fragment discovery. Confidence is qualitative.

| ID | Prediction | Evidence in compiled code |
|---|---|---|
| A | JPEG image codec, likely an encoder, high confidence | Constants 19595, 38470 and 7471 sum to 65536 and suggest luminance conversion. The combination with transform coefficients 0.70710677 and 0.38268343, many byte stores and quality-scaling constants 5000, 100 and 50 suggests JPEG encoding. |
| B | Zstandard general compression, high confidence | The i32 constant −47205080 has unsigned bits 0xFD2FB528. Catalog f42 computes the characteristic size bound n + (n >> 8) + (n < 131072 ? (131072 − n) >> 11 : 0). Almost entirely integer work. |
| C | WebP image codec, likely including encoding, high confidence on family, moderate on direction | Packed pixel operations, 506832829 (0x1e35a7bd), coefficients 35468 and 5352, color conversion constants 19077 and 26149, and repeated log₂-related floating point arithmetic. |

I am predicting families, not package names or versions. The blind comparison is not evidence that the three share a codec implementation. The clearest commonality is low-level utility logic, especially size classes, masks and address arithmetic.

## Locked numerical results

705 defined functions. Distinct expression keys per input were 586, 662 and 1,137. There were 2,209 distinct keys in total. Of those, 143 appeared in at least two modules and 33 in all three. The automatic filter kept 27 non-nested, three-or-more-operation fragments, including six in all three. A 680-byte Wasm module exports these 27. A separate discovery pass found 301 initial cross-shape/argument-order candidates. 92 survived additional probes. These are hypotheses.

One finding to test against the reveal is the conditional shift f155 in A and B versus f153 in C. C reverses both the condition and select operands. Another is f409 in A and B versus f44 in C, where a redundant conditional tests whether the adjustment is zero. f228 and f505 distribute a left shift over an addition. All three identities follow from the indicated control or modular arithmetic, regardless of the package names.

A and C have 80 shared expression keys, B and C 70 and A and B 59 (including the 33 common to all). That ordering alone would be weak evidence for grouping A and C. It is partly explained by C having a larger inventory. No public product behavior was tested with erased data.
