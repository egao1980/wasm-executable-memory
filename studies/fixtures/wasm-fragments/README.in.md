# Finding shared code inside larger Wasm functions

Open [the interactive English / Russian walkthrough](fragments.html) or run `node verify.mjs`. No package installation is required. The two input binaries are the same files as in the previous whole-function comparison. No source implementation or JS wrapper was consulted.

## What changed

An expression can be lifted out of a function even if the containing functions have different signatures, control flow and effects. This is called outlining. Similar code can arise from common algorithms, generated code or compiler inlining. Binary evidence alone does not identify the origin.

1. Use wasm-protocol to validate the binaries and obtain both flat and folded WAT forms. Traverse each folded tree. Keep scalar expressions with two or more operations, one to three distinct local inputs, no loads, stores, calls, control flow or local mutation and no trapping integer division, remainder or float-to-integer conversion. Preserve operand order. Renumber locals by first use while retaining their types and aliases. Type each fragment with type-instructions and validate the compiled catalog.
2. Match expression trees structurally. Of 305 Resize and 4,247 Photon unique keys, 185 coincide. Removing shapes contained in longer shared expressions leaves 109 maximal shapes. These counts are shapes, not independent algorithms. See expressions.tsv. The expression text uses Lisp printing of WAT forms.
3. Find differently shaped computations by grouping typed execution results. Try input permutations, reject constant fingerprints and compare results with Object.is including signed zeros. NaN payloads are ignored. Of 180 proposed pairs after 112 probes, 93 survived 5,460 correlated inputs and 8,192 more cases. Some are permutations or subexpressions. A match alone does not authorize a rewrite. For example, Resize #177 and Photon #47 in the expression catalog can disagree on (8, 0) despite passing the pilot.
4. Review eight representative identities. The Datalog query joins the reviewed pairs against actual discovery results. Only those matches are rewritten. Names and the decision to promote these eight are human-readable analysis choices. The scan, comparisons, lifting, remapping, emission and validation are automated. This pipeline is specialized to these modules.
5. The rewriter imports eight shared helpers, adjusts direct call, export and element function indices, replaces local expression evaluations with calls, then validates the emitted bytes. The original arguments are loaded once per distinct local in their binding order. The chosen expressions have no side effects between reads. No floating-point reassociation is used.

## Why these eight were accepted

| Helper | Expression IDs A / B | Identity checked |
|---|---|---|
| byte16_f32 | 18 / 2862 | Bits 16–23 can be masked before or after an unsigned shift. The integer is at most 255, exactly representable as f32. Photon also uses shape 18. |
| shift_by_class | 25 / 1820 | Invert eq/ne and exchange both select operands. Shift amounts use Wasm's i32 rules. |
| aligned_minus40 | 45 / 1830 | Subtraction and addition of a negative constant coincide modulo 2³². The mask stays in place. |
| aligned_size20 | 102 / 1859 | The low 32 bits of 20 × (x + 1) plus 7 equal 20 × x + 27 modulo 2³², even when the multiply is widened. Both clear the low three bits. |
| adjust_tau | 165 / 3332 | Signed x ≥ 0 iff x > −1. Both choose the same sign for 2π and do one f64 addition. |
| adjust_pi | 167 / 3334 | The same predicate identity selects the sign of π. |
| poly5 | 224 / 224 | Identical five-stage Horner evaluation with the same f32 rounding points, inside Resize function 19 and Photon function 222. |
| poly4 | 250 / 250 | Identical four-stage polynomial in those two different parent functions. |

## Evidence and limits

- Run `node discover.mjs` to regenerate candidates.tsv. Run `node verify.mjs --save` to confirm the extraction and write coverage.json. The reference copies add test exports and match their respective originals byte for byte outside that section. Function IDs in sites.tsv are the original indices. The diagnostic builds use a separate counter import and expose selected parent functions. Both diagnostic and clean outlined builds were compared against the references on all 46 image tests.
- The harness checked 65,536 input cases per extracted helper against both compiled expression bodies, 49,152 parent function evaluations, allocation addresses and memory after an allocator workload. The image cases exercise all four tested Resize modes and five Photon modes, oil, selective color conversion, sharpening, three encode/decode paths and a 2 × 2 RGBE fixture. Each library is compared against its own original. The libraries need not produce identical images to each other.
- The clean modules use a shared import namespace named `fragments`. They require a loader that binds the exports from fragments.wasm. The original host imports stay in place. Untested host paths throw in the test harness. No throughput or complete semantic equivalence claim is made. The two clean modules plus fragments.wasm occupy 353 more bytes than the two input modules.
- `expressions.wasm` is a catalog used only for testing. `fragments.wasm` is the actual 382-byte reusable library. `*-outlined.wasm` are the clean rewritten libraries. `*-coverage.wasm` and `*-reference.wasm` are diagnostic variants. `results.txt` and `coverage.json` contain recorded evidence.

## Inputs and notices

[Resize 2.1.1](https://registry.npmjs.org/@jsquash/resize/-/resize-2.1.1.tgz), lib/resize/pkg/squoosh_resize_bg.wasm, is included unmodified. See LICENSE-resize and LICENSE.codec.md. [Photon 0.3.3](https://registry.npmjs.org/@silvia-odwyer/photon/-/photon-0.3.3.tgz), photon_rs_bg.wasm, is included as blind.wasm after removing custom sections using wasm-tools strip --all. See LICENSE-photon.md. This experiment uses the input files from the earlier comparison. Both libraries contributed compiled expressions to the catalog. The eight shared implementations use the Resize variants. Other changes are described above.

## Rebuild in a Lisp image

Use a scratch copy of this directory as your working directory. Evaluate the blocks in CL-USER with wasm-protocol 0.18.0, wasm-backend-lisp 0.10.0, logic-backend-datalog 0.8.0 and SBCL 2.6.11. IDs in this experiment depend on hash table enumeration order. Confirm the generated catalog matches the supplied one before reusing its ID-based selections on other runtimes. A scratch rebuild reproduced the shared module byte for byte.

### Compile the expression catalog

```lisp

(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(defparameter *source-bin* #p"squoosh_resize_bg.wasm")
(defparameter *original* (stack-wasm:validate-module (stack-wasm:read-wasm *source-bin*)))
(defparameter *fields* (rest (first (stack-wasm:wat-forms *original* :style :flat))))
@@include(pipelines/resize/fields-of.md)@@(defparameter *functions* (fields-of 'func))
(defparameter *types* (fields-of 'type))
(defparameter *photon* (stack-wasm:validate-module (stack-wasm:read-wasm #p"blind.wasm")))
(defparameter *pfields* (rest (first (stack-wasm:wat-forms *photon* :style :flat))))
(defparameter *pf* (let ((*fields* *pfields*)) (fields-of 'func)))
(defparameter *pimports* (let ((*fields* *pfields*)) (fields-of 'import)))
(defparameter *base* (count 'func *pimports* :key (lambda (x) (first (fourth x)))))

(defparameter *out-dir* #p"./")
@@include(pipelines/fragments/emit-module.md)@@(defparameter *fa* (folded-functions *original*))
(defparameter *fb* (folded-functions *photon*))

@@include(pipelines/fragments/arithmetic-tree.md)@@(defparameter *ta* (collect-blocks *fa* 0))
(defparameter *tb* (collect-blocks *fb* *base*))
(defparameter *both* (sort (loop for k being the hash-keys of *ta* when (gethash k *tb*) collect k) #'> :key (lambda (k) (operations (second k)))))

@@include(pipelines/fragments/infer-key.md)@@(defparameter *maximal* (loop for k in *both* unless (some (lambda (parent) (contained k parent)) *both*) collect k))
(defparameter *keys* (remove-duplicates (append (loop for k being the hash-keys of *ta* collect k) (loop for k being the hash-keys of *tb* collect k)) :test #'equal :from-end t))

(defparameter *results* (loop for k in *keys* collect (infer-key k)))
@@include(pipelines/fragments/fragment-fn.md)@@(list (count nil *results*) (make-catalog))
```

Run `node discover.mjs` in the same directory to produce candidates.tsv.

### Outline the reviewed matches

```lisp
(defparameter *verified* '((224 224 "poly5") (250 250 "poly4")
   (18 2862 "byte16_f32") (25 1820 "shift_by_class") (102 1859 "aligned_size20")
   (165 3332 "adjust_tau") (167 3334 "adjust_pi") (45 1830 "aligned_minus40")))
@@include(pipelines/fragments/fragment-program.md)@@(defparameter *chosen*
 (loop for q in (stack-logic:query (fragment-program) '(selected ?a ?b ?name))
       collect (mapcar (lambda (v) (cdr (assoc v q))) '(?a ?b ?name))))
(assert (= 8 (length *chosen*)))
@@include(pipelines/fragments/fkey.md)@@(list *chosen* (make-shared))
@@include(pipelines/fragments/linearize.md)@@(defparameter *ar* (outline "resize" *fields* 0 *ta* :left '(4 19)))
(defparameter *br* (outline "photon" *pfields* *base* *tb* :right '(309 310 359 222)))
(outline "resize" *fields* 0 *ta* :left nil)
(outline "photon" *pfields* *base* *tb* :right nil)
(with-open-file (s (merge-pathnames "sites.tsv" *out-dir*) :direction :output :if-exists :supersede)
 (format s "library~csite~cparent~chelper~cexpression~clocals~%" #\Tab #\Tab #\Tab #\Tab #\Tab)
 (loop for res in (list *ar* *br*) do
  (loop for (label id name k vars) in (fourth res) for site from 1 do
   (format s "~a~c~d~c~d~c~a~c~d~c~{~d~^,~}~%" label #\Tab site #\Tab id #\Tab name #\Tab k #\Tab vars))))
(list (third *ar*) (third *br*))
```

Run `node verify.mjs --save` again. The coverage counters are separate from the clean rewritten modules.
