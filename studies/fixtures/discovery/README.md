# From an output byte to a traversal

Open demo.html locally. Switch between English and Русский. Compare the reverse and faulty forward builds with the same three input pixels. The page executes embedded binaries and records memory at each loop entry and at return. It also checks the complete final page against an uninstrumented run. The control buttons move through these recorded snapshots. The amber area in the in-place example is the permitted scratch buffer.

## Results

The previous map3_planar_v1 compiler supplied a forward loop and a fixed address scheme. This experiment removes that loop and its placement formulas. The contract returns one byte of expected output at a supplied offset in a reference snapshot. It never iterates, stores a value, calls a donor, or describes temporary values. The planner reads the compiled contract, one arithmetic bank and 19 loop banks. It has no access to the original source code. These are guided workloads designed to exercise previous discoveries.

| Request | Admissible direct schedules | Selected implementation | Size |
|---|---:|---|---:|
| planar | 52 | convert.wasm · fused forward traversal | 367 B |
| shrink | 2 | compact.wasm · forward in-place reduction to luma | 236 B |
| shifted | 2 | mix.wasm · reverse traversal with two shared i32 values | 372 B |
| cycle | 0 | No plan under this grammar | — |
| room | 0 | staged.wasm · copy to scratch then fused traversal | 450 B |

The 52 schedules count 13 ordered partitions of the three output streams times four distinct normalized control fragments. Two forms implement each direction. The search uses one control fragment across all groups and a fixed stream order inside each group. Distinct schedules can have the same observable effect. With arithmetic choices, planar had 156 candidate plans. See search.sexp and the .plan.sexp files.

The new planar converter is 7 bytes larger than the previous 360-byte version. It reproduced bars.y4m byte for byte and passed the prior Wasm verifier. Forcing separate passes gave 495 bytes and three traversals. Removing all forward fragments gave reverse.wasm, a 371-byte working version. Removing all loop donors or all arithmetic donors stopped synthesis.

The shifted contract expresses its last two outputs with flattened coefficient triples (19081, −43197, 24116) and (−38519, 5035, 33484). The planner found two common dot products U and V in functions 106 and 105, with a permutation for 105. It reconstructed the numerators as V+U and U−V before bias and shift. Values stay in Wasm locals. There are three donor calls per pixel including luma, versus five with sharing disabled in unshared.wasm. This is 40% fewer calls. It does not measure speed. Disabling two-function composition stopped synthesis. Removing module A's loop fragments led to a working alternative from D in different.wasm.

The cycle and room contracts have the same expected output for the same original input. The former forbids scratch and the planner rejected it. The latter permits 3n extra bytes. The planner found three byte-copy candidates, considered saving the input or staging the result and chose a snapshot of the input. It linked the entire pool/A.wasm function 827, then ran a transform using the loop control of function 53. Removing recognized transfers stopped this synthesis. A separate diagnostic forces an unsafe forward loop on shifted. For two input pixels red and green, the correct last three bytes are 145, 44, 138. The faulty build returns 125, 95, 124. Never deploy bad-forward.wasm.

## Run without compilation

Use Node.js, tested on 26.15.0. No npm dependencies. Run these commands from the unpacked directory. Use a fresh output name for the converter.

```sh
shasum -a 256 -c SHA256SUMS
node verify.mjs
node demo.mjs
node convert.mjs 320 180 bars.rgb result.y4m
cmp result.y4m bars.y4m
```

The Node wrapper accepts packed RGB24 frames and handles Y4M headers and file I/O. Wasm does all pixel processing. verify.mjs uses a separate immutable memory for the contract. It exhaustively compares all 16,777,216 RGB triples in 256 batches per valid build, then checks 726 calls per build across different sizes and addresses, including memory growth. All 2,568 accepted and 3,240 rejected calls matched status and every memory byte. The previous test module independently checks the three disjoint planar builds. Exhaustiveness concerns pixel values in a fixed layout. Other layout checks are sampled. The demo was tested in Node with simulated UI controls, without inspecting browser rendering.

## Rebuild

SBCL 2.6.11, ASDF and the cl-stack dependencies in build.sh are required only for synthesis. The launcher uses installed versions from the local cl-repository cache when available. Alternatively set CL_SOURCE_REGISTRY. No packages are downloaded. BUILD.md is executable input. Use trusted local fixtures and a fresh directory. The zero-argument mode regenerates the fixtures, ablations, traces and plans. The two-argument mode excludes that entire section and takes request and output stems without extensions.

```sh
sh build.sh
shasum -a 256 -c repeat.sha256
sh build.sh shifted trial
cmp trial.wasm mix.wasm
```

In a separate scratch directory, the two-argument build also reproduced mix.wasm with the request renamed query.wasm and 19 bank files renamed numerically in the same order. Only build.sh, BUILD.md and the binary inputs were present. This checks independence from filenames and TSV metadata. Export names within the request define its ABI. Pool function names are ignored. Source order can affect tie breaking.

## Contract and search boundary

* The reference imports env.memory. effects(n) returns 3n input bytes, w·n output bytes for w in 1…3, and the alias rule. −1 requires disjoint buffers. A nonnegative value requires dst = src + value. An optional fourth result permits 3n scratch bytes immediately after the input when alias is zero. byte(n,j) returns the required byte at output offset j using the immutable source at zero. The implementation imports env.memory and exports run(src,dst,n) with unsigned wasm32 arguments. It returns 1 on success or 0 before any writes on invalid bounds or aliasing. The generated preflight uses i64. Zero count skips all loop entries after checking spans and alias relation.
* The restricted evaluator samples n=5 and 6, groups output offsets by their input read tuples and fits affine accesses a·i + b·n + c. It checks those candidates symbolically with i and h = n−1−i nonnegative. Division and remainder use a candidate quotient and verify 0 ≤ remainder < divisor. Inputs are three byte reads per output expression. The output is a fixed-point affine expression with a final signed shift and byte range. The layout checker admits packed and planar tilings. It is specialized to these domains.
* From 7,795 stored functions the miner found 8,877 loop occurrences. It retained 1,610 eligible unit-counter tails, four after local renaming and deduplication. It reuses the opening loop, sliced recurrence, conditional branch and end. The original payload is replaced. The miner recognizes restricted increments with endpoint comparison and decrements to zero. Separately it symbolically recognizes whole countdown byte-copy functions by their effects and state changes.
* Direct alias safety requires that each destination miss each conservative interval of future reads. The current implementation requires one fused group for aliases. It tries full-buffer staging only when direct scheduling fails and the contract permits it. The search includes argument permutations, one or two donor expressions per output, addition or subtraction, bias and shift, ordered groupings, and subsets of recurring expressions to retain in locals. A Datalog minimum picks the lowest flat WAT token cost including callee bodies, breaking ties by enumeration order. This is a deterministic heuristic. It cannot invent arbitrary unbounded control flow, partial buffering, permutation cycles, or new arithmetic primitives.
* The compiler decodes and validates the generated binary and checks that it contains the selected bodies and emitted instructions. This is a consistency check sharing the emitter's assumptions. The tests use actual Wasm execution. Neither amounts to a general machine-checked proof. The original 497 higher-level kernels are not the input here. The needed operations come from the older expression catalog and the stored loop pool. Provenance A is JPEG, C WebP and D Brotli. Retain notices/ and review original licenses before redistribution.

## Кратко по-русски

Откройте demo.html и выберите «Русский». Контракт описывает значение каждого выходного байта и допустимые области памяти. Направление обхода, число проходов и временные значения выбирает планировщик. При сдвиге выхода на три байта прямой обход портит следующий пиксель. Обратный обход сохраняет исходные данные. Для преобразования на месте без дополнительной памяти допустимый план не найден. Если разрешить ещё 3n байтов, планировщик находит готовый цикл копирования и сохраняет входные данные.

Восемь корректных сборок прошли проверку всех 16 777 216 цветов каждая. Дополнительно проверены 5 808 вызовов с разными адресами и длинами. Это эксперимент в ограниченном классе задач. Общая корректность произвольной программы не доказана.
