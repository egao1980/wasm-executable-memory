# From an executable contract to a frame converter

Open **demo.html** offline. Switch between English and Русский, change the pixel, then select the faulty build and run the exhaustive test. The page contains the actual request, compiled apps and Wasm test. It runs them locally. Synthesis happens at build time.

## Run on your own frames

Use Node.js (tested on 26.15.0). No npm packages or network access are required. Work in the extracted contracts directory. Use new names for output files.

```sh
node verify.mjs
node convert.mjs 320 180 bars.rgb sample.y4m
cmp sample.y4m bars.y4m
ffprobe -v error -show_entries stream=width,height,pix_fmt,color_range sample.y4m
```

The last step uses optional FFmpeg tools. The host accepts one or more tightly packed RGB24 frames in row order. Pass width, height, input, output and optionally integer frames per second (default 25). It caps each frame at 64 megapixels (2^26 pixels). The host handles files, memory allocation and Y4M headers. The synthesized Wasm implements the pixel transforms, loop, plane layout and checks. bars.rgb comes from node sample.mjs. FFmpeg recognized the sample as 320 × 180, yuv444p, TV range. Decoding the sample back to RGB24 changed any channel by at most one level in this run. That observation applies to these bars.

## Rebuild or supply a different contract

The application, tests and demo work without Lisp. For synthesis use SBCL (tested on 2.6.11), ASDF and the cl-stack systems listed in build.sh. The launcher looks first for those installed versions under the user's cl-repository cache when CL_SOURCE_REGISTRY is unset. CL_REPO_SYSTEMS can name another cache root. Alternatively configure ASDF yourself. The launcher creates a local .build-cache folder. No dependencies are downloaded. The complete compiler is in BUILD.md. The shell launcher extracts its executable blocks.

```sh
sh build.sh rgb trial
node check.mjs rgb trial
cmp trial.wasm convert.wasm
```

The two stems name an existing contract and a new output. This mode skips the entire fixture section. The planner consumes just the contract and bank/catalog.wasm. Inspect trial.wat, trial.proof.sexp and test-trial.wat. To change the contract, copy rgb.wat, reorder or remove one of the channel expressions, adjust the result arity, and assemble it with wat2wasm or stack-wasm. Run the above commands with your new stems and omit cmp. Trusted local inputs only.

To regenerate all built-in examples in a scratch copy, run the following. The zero-argument build overwrites the included fixtures. It also runs rejection checks and builds the deliberately wrong output.

```sh
sh build.sh
node verify.mjs
node demo.mjs
```

## What the experiment found

The 144-byte rgb.wasm contract returns Y, Cb and Cr. The color coefficients were chosen after inspecting the prior catalog. This is a guided synthesis experiment. It measures whether a known computation can be recovered and assembled, with no claim of blind discovery or performance gains. The compiler has no color-specific matching rules, donor IDs or names. Its accepted mathematical family and the guarded frame loop were written for this experiment.

Of 2,209 stored functions, 27 fit the three-input affine subset. The planner considered six possible argument orders per function. The three output planes had 1, 1 and 3 matching routes respectively. Datalog minimizes the number of flat WAT tokens in the donor and bias adjustment, breaking ties in binary function order and then lexicographic permutation order. This is a deterministic proxy for simplicity.

| Request | Application | Functions copied unchanged | Observation |
|---|---|---|---|
| RGB to Y, Cb, Cr | convert.wasm, 360 bytes | 107, 106, 105 | Calls 105 with G, R, B |
| Same, with 105 removed from search | alternate.wasm, 360 bytes | 107, 106, 108 | Calls 108 with R, G, B |
| BGR to limited-range luma | gray.wasm, 245 bytes | 107 | Calls 107 with the input reversed |

The main app copies 33 donor instructions, including all nine coefficient multiplies and six additions for the three dot products. It adds biases, shifts, argument adapters, memory accesses, loop control and preflight checks. All selected functions trace to module C, webp-wasm 1.0.6. Post-build attribution uses bank/catalog.tsv and notices/previous-inputs.json. The 497 later procedure kernels do not supply this math. This run uses the earlier expression bank. Keep notices/ with the bundle and review the original licenses before redistribution.

Removing 107 or the entire bank stops synthesis for RGB. missing.wasm is a valid uncovered transform. unsafe.wasm overflows the signed numerator. Both are rejected. wrong-order.wasm is a deliberately corrupted app that skips the G/R swap. Symbolic verification rejects it. Its first differing pixel is (0, 1, 2), producing (17, 129, 128) where the contract gives (17, 129, 127).

## What was checked

Each of the three valid builds passed the exhaustive 16,777,216-pixel test. Each also ran 674 deterministic calls against an independent JS formula and a complete memory snapshot, including calls after memory growth, adjacent buffers, out-of-range and overlapping spans, wrap attempts and empty input. The 2,022 calls comprise 920 successes and 1,102 correctly refused calls. Both primary builds were repeated and compared byte for byte. See verification.txt and CONTRACT.md for scope and assumptions.

The Node tests of demo.html exercise a simulated DOM and the embedded WebAssembly binaries. Browser rendering was not inspected. To check the distributed files before rebuilding, use shasum -a 256 -c SHA256SUMS.

## Кратко по-русски

Откройте demo.html и нажмите «Русский». Приложение переводит упакованные кадры RGB в три плоскости Y, Cb и Cr. Весь расчёт пикселей выполняется в Wasm. Оболочка Node читает исходные кадры и записывает Y4M. Для примера запустите `node convert.mjs 320 180 bars.rgb sample.y4m`.

Контракт задаёт формулы и порядок каналов. Компилятор находит подходящие функции в накопленной памяти, выбирает перестановку аргументов и добавляет цикл и защиту памяти. Коэффициенты выбраны после изучения каталога. В эксперименте использованы три ранее извлечённых фрагмента WebP. При удалении одного из вариантов компилятор нашёл замену.

Команда `node verify.mjs` проверяет все 16 777 216 цветов и отдельно тестирует границы буферов. Для версии с намеренной ошибкой первый контрпример — RGB (0, 1, 2). Полный перебор охватывает цвета при фиксированном размещении данных. Обоснование корректности цикла и ограничения приведены в CONTRACT.md.
