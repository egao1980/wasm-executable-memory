# Semantic loop extension

For the complete rebuild, run the four blocks in ANALYZER.md first, in order, in a single CL-USER image with *out-dir* set to the extracted directory. Keep pool/ present. These blocks use the same image and the same stack-wasm reader, validator and writer. Use a clean copy. Each step writes into that copy.

## 1. Extract and validate typed loops

The two extra function imports in the tapped modules provide a bounded loop-entry counter and an effective-address observer. The regular exports import only linear memory. All candidates come from earlier normalized binary trees. The loop index is counted by opcode, starting at 1. Individual exports do not require any metadata to execute.

```lisp
(defparameter *sk* (make-hash-table :test 'equal))
(defparameter *sn* (make-hash-table :test 'equal))
@@include(pipelines/semantic/sx-type.md)@@(sx-export)
```

## 2. Probe

Run `node semantic.mjs` from this folder. It produces screen.json, validation.json and validated.sexp. Only read the generated S-expressions from a trusted local run.

## 3. Load earlier bodies and locate substitutions

```lisp
(defparameter *sx-bank* (make-hash-table :test 'equal))
@@include(pipelines/semantic/sx-read.md)@@(sx-read)
(defparameter *sx-pairs* (with-open-file (s (merge-pathnames "validated.sexp" *proc-home*)) (read s)))
(defparameter *sx-options* (make-hash-table :test 'equal))
(defparameter *sx-locations* (make-hash-table))
@@include(pipelines/semantic/sx-locate.md)@@(sx-locate)
(defparameter *sx-current* nil)
(defparameter *sx-shadow* nil)
@@include(pipelines/semantic/sx-select.md)@@(sx-count)
```

## 4. Link the semantic builds

Provider code comes from the regular pool Wasm readback. The linker remaps local indices and emits the target's writeback ABI. The shadow build uses the target code with per-instruction probes. The other traced build counts real calls to providers. The uninstrumented build runs separately.

```lisp
@@include(pipelines/semantic/sx-name.md)@@(loop for i from 1 to 12 collect (sx-build i))
```

## 5. Check readback and build the demonstration

```lisp
@@include(pipelines/semantic/sx-demo.md)@@(sx-demo)
(loop for i from 1 to 12 collect (list i (sx-check i "semantic" (1- i)) (sx-check i "frozen" 0)))
```

Run the remaining Node checks from README.md. The HTML is a snapshot of this run. Its embedded duos.wasm should match the regenerated demo byte for byte.
