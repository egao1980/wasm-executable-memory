# Comparing compiled functions in two Wasm libraries

[Open the bilingual comparison](compare.html) locally. Run `node compare.mjs` to reproduce the tests without npm dependencies. The reference modules differ from their respective inputs only in their exports, after stripping Photon's custom sections. The test checks these byte ranges before executing the candidates.

## Inputs and changes

- **A** is [@jsquash/resize 2.1.1](https://registry.npmjs.org/@jsquash/resize/-/resize-2.1.1.tgz), lib/resize/pkg/squoosh_resize_bg.wasm, SHA-256 5b1f702d502c4d0a70b99f78691bd554d566ba95859e4c57af5435955a1d74a5. See LICENSE-resize and LICENSE.codec.md.
- **B** is [@silvia-odwyer/photon 0.3.3](https://registry.npmjs.org/@silvia-odwyer/photon/-/photon-0.3.3.tgz), photon_rs_bg.wasm, SHA-256 06e9f6b245d53b488244e04dfe30e6731c029526101c6400e6490057fcfbdd04. See LICENSE-photon.md. Both npm archives were checked against their integrity metadata. Only the binaries and license notices were used. Run `wasm-tools strip --all photon_rs_bg.wasm -o blind.wasm` to repeat the name removal.
- **scan.tsv** records the structural scan. The declared function index includes imported functions. **pairs.tsv** records pairs with matching unary return values. **results.txt** captures the final run.
- **a.wasm** and **b.wasm** contain isolated candidates, callees and private state with remapped indices. **a-probe.wasm** and **b-probe.wasm** expose corresponding original functions. **resize-kernels** and **photon-kernels** isolate the three winners for side-by-side WAT inspection.
- **shared.wasm** is a new import-free, state-free module using the Photon representatives with three assigned names. The two **-linked** copies add typed imports and probes, shift indices and replace matched bodies with forwarding calls. These are experiment builds. The harness supplies throwing functions for the unused original host imports. Only selected functions and wrappers were exercised. The public image-processing pipelines, JS interoperability and unrelated functions have not been regression tested.

## Method and bounds

The structural pass compares all pairs of function forms after dropping the module-local type index, requiring matching parameter and result forms and refusing direct calls and state accesses. The maximum helper and constant-one function matched. Exact body identity here refers to the decoded forms.

The behavioral pass scans for f32 → f32 functions and (i32, f32) → f32 functions whose leading parameter is unused. It isolates the complete direct dependency graphs for these two inputs. The screening grid covers −4 to 4 in steps of 0.25. The second set includes half-grid offsets, random float32 bit patterns, boundaries, signed zeros, infinities and NaNs. These are case counts, not counts of unique values. Object.is distinguishes signed zero and treats all NaNs as equal. The maximum helper was also tested with independent second arguments.

A total of 18 unary pairs agreed, including aliases. Datalog takes the union with structural matches and excludes constants, forwarding stubs and any transitive memory, table, global, import or indirect-call dependency observed in these binaries. This is a conservative selection for these specific modules, not general effect inference. Float comparisons establish sampled agreement. They do not prove equivalence, infer original source names, or establish compiler provenance. #46 and #1465 illustrate why memory effects matter. A fresh instance at input 0.25 returns zero on both sides, but B changes bytes 1048574 and 1048575. Those may be scratch memory.

## Reproduce the analysis in a Lisp image

Start in a scratch copy of the unpacked directory with wasm-protocol 0.18.0, wasm-backend-lisp 0.10.0 and logic-backend-datalog 0.8.0 available. Evaluate the following in CL-USER. These forms write new output files. The index rewrites are specific to the input modules, which lack start sections and use direct call instructions and element entries for the affected references.

### 1. Load and scan

```lisp
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(defparameter *source-bin* #p"squoosh_resize_bg.wasm")
(defparameter *original* (stack-wasm:validate-module (stack-wasm:read-wasm *source-bin*)))
(defparameter *fields* (rest (first (stack-wasm:wat-forms *original* :style :flat))))
@@include(pipelines/resize/fields-of.md)@@(defparameter *functions* (fields-of 'func))
(defparameter *types* (fields-of 'type))
@@include(pipelines/resize/direct-calls.md)@@(defparameter *photon* (stack-wasm:validate-module (stack-wasm:read-wasm #p"blind.wasm")))
(defparameter *pfields* (rest (first (stack-wasm:wat-forms *photon* :style :flat))))
(defparameter *pf* (let ((*fields* *pfields*)) (fields-of 'func)))
(defparameter *pimports* (let ((*fields* *pfields*)) (fields-of 'import)))
(defparameter *base* (count 'func *pimports* :key (lambda (x) (first (fourth x)))))
@@include(pipelines/match/closed-indices.md)@@(defparameter *pc* (closed-indices *pf* *base*))
@@include(pipelines/match/pb.md)@@(defparameter *closed* (closed-indices *functions* 0))
@@include(pipelines/match/unary-p.md)@@(defparameter *ra* (candidates *functions* 0))
(defparameter *rb* (candidates *pf* *base*))
@@include(pipelines/match/body-matches.md)@@(list *ra* *rb* (closure *ra* *functions* 0) (closure *rb* *pf* *base*) (body-matches *functions* *pf*))
```

### 2. Build probes and isolated modules

```lisp
(defparameter *out-dir* #p"./")
@@include(pipelines/match/emit-module.md)@@(defparameter *aexp* (sort (remove-duplicates (append (mapcar #'first (body-matches *functions* *pf*)) (copy-list *ra*))) #'<))
(defparameter *bexp* (sort (remove-duplicates (append (mapcar #'second (body-matches *functions* *pf*)) (copy-list *rb*))) #'<))
(list (isolate "a" *functions* *fields* 0 *aexp* :wat nil)
      (isolate "b" *pf* *pfields* *base* *bexp* :wat nil)
      (exposure "a" *fields* *aexp*) (exposure "b" *pfields* *bexp*))
@@include(pipelines/match/wrapper-of.md)@@(with-open-file (s (merge-pathnames "scan.tsv" *out-dir*) :direction :output :if-exists :supersede)
  (format s "library~cindex~cunary~cclosed~cforwards~cconstant~ccalls~cstate~%" #\Tab #\Tab #\Tab #\Tab #\Tab #\Tab #\Tab)
  (loop for fs in (list *functions* *pf*) for base in (list 0 *base*) for lib in '("a" "b")
        for closed in (list *closed* *pc*) do
    (loop for f in fs for i from base for code = (nthcdr (+ 2 (length (sig f))) f) do
      (format s "~a~c~d~c~d~c~d~c~a~c~d~c~{~a~^,~}~c~{~a~^,~}~%"
        lib #\Tab i #\Tab (if (unary-p f) 1 0) #\Tab (if (member i closed) 1 0)
        #\Tab (or (wrapper-of f) "") #\Tab (if (and (eq 'f32.const (car code)) (= 2 (length code))) 1 0)
        #\Tab (direct-calls f) #\Tab (state-ops f)))))
```

Run `node compare.mjs --write-pairs --discover-only` to produce the match list before linking.

### 3. Select, name and link the candidates

```lisp
@@include(pipelines/match/match-facts.md)@@(defparameter *selection*
  (stack-logic:make-program
   :facts (append (match-facts)
       (loop for (a b) in (body-matches *functions* *pf*) collect `(same-body ,a ,b))
       (loop for i in *closed* collect `(left-free ,i))
       (loop for i in *pc* collect `(right-free ,i))
       (loop for f in *pf* for i from *base* when (wrapper-of f) collect `(wrapper ,i))
       (loop for f in *functions* for i from 0 for body = (nthcdr (+ 2 (length (sig f))) f)
             when (and (eq (first body) 'f32.const) (= 2 (length body))) collect `(constant-fn ,i)))
   :rules '((rule (candidate ?a ?b) :- (value-pair ?a ?b))
            (rule (candidate ?a ?b) :- (same-body ?a ?b))
            (rule (reusable ?a ?b) :- (candidate ?a ?b) (left-free ?a) (right-free ?b)
                  (not (constant-fn ?a)) (not (wrapper ?b))))))
(stack-logic:query *selection* '(reusable ?a ?b))
(defparameter *labels* '((23 . "catmull_rom") (54 . "triangle") (44 . "max_prefer_first")))
(defparameter *common-labels* nil)
@@include(pipelines/match/relink.md)@@(let* ((pairs (stack-logic:query *selection* '(reusable ?a ?b)))
       (left (mapcar (lambda (pair) (cdr (assoc '?a pair))) pairs))
       (right (mapcar (lambda (pair) (cdr (assoc '?b pair))) pairs))
       (*common-labels* (loop for a in left for b in right collect
                        (cons b (or (cdr (assoc a *labels*)) (format nil "pair_~d_~d" a b))))))
  (list (isolate "shared" *pf* *pfields* *base* right :labels *common-labels*)
        (relink "a-linked" *fields* 0 left *aexp*)
        (relink "b-linked" *pfields* *base* right *bexp*)))

(list (isolate "resize-kernels" *functions* *fields* 0 '(23 54 44))
      (isolate "photon-kernels" *pf* *pfields* *base* '(1480 1969 1958)))
```

Re-run `node compare.mjs` to verify the relinked copies. Names are assigned after discovery. The three original Photon function bodies supply the shared implementation. The first two have the simpler single-input signature and the maximum helper has identical decoded instructions.
