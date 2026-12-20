# Inside a Wasm image resizer / Внутри Wasm-модуля масштабирования изображений

Open [the interactive analysis](inside-wasm.html) in a browser with WebAssembly enabled. It works offline. [Русская версия](inside-wasm-ru.html) работает без подключения к сети. Язык можно переключить вверху страницы.

Run `node verify.mjs` in this directory for a dependency-free check. See [REPRODUCE.md](REPRODUCE.md) for the analysis and extraction forms used in the live Lisp image.

## Input and changes

The original squoosh_resize_bg.wasm was taken from lib/resize/pkg/ in [@jsquash/resize 2.1.1](https://registry.npmjs.org/@jsquash/resize/-/resize-2.1.1.tgz). The npm archive integrity matched the registry metadata. Its original Wasm file has SHA-256 5b1f702d502c4d0a70b99f78691bd554d566ba95859e4c57af5435955a1d74a5. LICENSE and LICENSE.codec.md are the package and codec notices.

- reference.wasm adds exports for 13 internal functions. The comparison verifies that only the export section changed.
- functions.tsv lists 67 original functions, direct calls, state-related instructions, known table slots and results of the dependency query. The table membership records initial slots rather than observed runtime calls.
- filters.wasm extracts #23, #24 and #54 with #44. channels.wasm extracts #31 and #52. closed.wasm contains all 12 state-independent functions, including the five just mentioned and their helper. These packages overlap.
- lanczos.wasm extracts #29, #4 and #61 with their original memory configuration, global and data. It has no host imports.
- Extracted modules have new exports and remapped type and function indices. Their WAT listings were generated from the binary analysis. Names are interpretations of measured behavior.
- sample.wasm is a new four-tap sampler linked to channels and filters. Its final conversion truncates. Its output for the black-to-white preset is 0, 51, 127, 203, 255 at quarter steps.

The tests cover the chosen functions on finite input sets. They do not prove full semantic equivalence or validate the whole resize pipeline. No library source or JavaScript wrapper was inspected.
