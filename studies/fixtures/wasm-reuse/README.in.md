# Recovering a reusable function from stripped WebAssembly

Run `node verify.mjs` in this directory. No npm packages are needed. All five binaries have matching WAT listings. The two C files document the input programs. The extraction starts with the binary alone.

| Binary | Bytes | Purpose |
|---|---:|---|
| pixels.wasm | 152 | Clang -O2, stripped. Two arithmetic exports call private function 1. The third reads memory. |
| clamp8.wasm | 60 | The original function body, its type and one new export. No memory, globals, imports or start function. |
| linked.wasm | 137 | The original library with the helper replaced by a typed import. Calls and exported indices have been remapped. |
| consumer.wasm | 129 | An independent client with two comparison functions and a new brighten operation. |
| inline.wasm | 153 | The same C operations compiled with the helper forced inline. |

The split costs 45 extra bytes for a single client. Its value here is reuse. The name `clamp8` is an interpretation of the body. The first select sets local 0 to the larger of the signed input and zero. The second select takes the smaller of that result and 255. In the consumer, brighten adds ten with wrapping i32 arithmetic before clamping.

The Lisp run checked every signed 16-bit input and both signed 32-bit extremes against the original arithmetic exports. Node independently checks the numbers, a known pattern across linear memory and an out-of-bounds trap. These are sampled comparisons over i32.

## Reproduce the analysis in a Lisp image

Use a scratch copy of this directory. The forms write the derived binaries and listings there. Start Lisp in that directory or adjust `*example*`. Evaluate each block in CL-USER in order. Tested with wasm-protocol 0.18.0, wasm-backend-lisp 0.10.0 and the 0.8.0 logic protocol and Datalog backend.

This walkthrough assumes this exact binary layout. It has one type, no imports, numeric function indices, only direct calls and one byte load. The fact collector recognizes just those operations. The extraction and remapping below are specific to the example. For other binaries inspect all index spaces, initializers, indirect calls, mutable state and effects before attempting a split.

### Load the binary and obtain folded WAT forms

```lisp
(asdf:load-system "wasm-backend-lisp")
(asdf:load-system "logic-backend-datalog")
(defparameter *example* #p"./")
(defparameter *pixels* (stack-wasm:validate-module (stack-wasm:read-wasm (merge-pathnames "pixels.wasm" *example*))))
(defparameter *form* (first (stack-wasm:wat-forms *pixels*)))
(list (asdf:component-version (asdf:find-system "wasm-protocol")) (asdf:component-version (asdf:find-system "wasm-backend-lisp")) *form*)
```

### Find helpers reachable from distinct exports

```lisp
(defparameter *fns* (loop for f in (cdr *form*) when (eq (car f) 'func) collect f))
(defparameter *facts*
 (append
   (loop for (kind name target) in (cdr *form*) when (and (eq kind 'export) (eq (first target) 'func))
         collect `(entry ,name ,(second target)))
   (loop for fn in *fns* for i from 0 append
     (labels ((walk (form)
                (when (consp form)
                   (append (when (eq (car form) 'call) (list `(calls ,i ,(second form))))
                           (when (eq (car form) 'i32.load8_u) (list `(reads-byte ,i)))
                           (mapcan #'walk (rest form))))))
       (walk fn)))))
(defparameter *graph*
 (stack-logic:make-program :facts *facts*
  :rules '((rule (reaches ?name ?target) :- (entry ?name ?root) (calls ?root ?target))
           (rule (reaches ?name ?target) :- (reaches ?name ?via) (calls ?via ?target))
           (rule (common-helper ?target) :- (reaches ?a ?target) (reaches ?b ?target) (/= ?a ?b)))))
(list *facts* (stack-logic:query *graph* '(common-helper ?n)) (stack-logic:query *graph* '(reaches ?export ?n)))
```

The query yields one candidate, function 1. Inspect its body with `(nth 1 *fns*)`. It only uses a local, constants, signed comparisons and select. The unrelated byte load belongs to function 3.

### Export the body and build a separate consumer

```lisp
(defparameter *index* (cdaar (stack-logic:query *graph* '(common-helper ?n))))
(defparameter *helper*
 (stack-wasm:validate-module
  (stack-wasm:wat
    `(module ,(second *form*) ,(nth *index* *fns*) (export "clamp8" (func 0))))))
(defparameter *consumer*
 (stack-wasm:validate-module
  (stack-wasm:wat
   '(module
      (import "pixels" "clamp8" (func $clip (param i32) (result i32)))
      (func (export "invert") (param i32) (result i32)
         (i32.sub (i32.const 255) (call $clip (local.get 0))))
      (func (export "double_value") (param i32) (result i32)
         (i32.mul (call $clip (local.get 0)) (i32.const 2)))
      (func (export "brighten") (param i32) (result i32)
         (call $clip (i32.add (local.get 0) (i32.const 10))))))))
(defparameter *inline* (stack-wasm:validate-module (stack-wasm:read-wasm (merge-pathnames "inline.wasm" *example*))))
(list (stack-wasm:write-wat *helper*) (stack-wasm:wat-forms *inline*))
```

### Write the binaries and instantiate them through a typed import

```lisp
(loop for mod in (list *pixels* *inline* *helper* *consumer*)
      for name in '("pixels" "inline" "clamp8" "consumer")
      for base = (merge-pathnames name *example*)
      do (with-open-file (s (make-pathname :type "wat" :defaults base) :direction :output :if-exists :supersede)
           (write-string (stack-wasm:write-wat mod) s))
         (unless (member mod (list *pixels* *inline*)) (stack-wasm:write-wasm mod :stream (make-pathname :type "wasm" :defaults base)))
      collect (list name (length (stack-wasm:write-wasm mod))))
(defparameter *engine* (make-instance 'wasm-backend-lisp:lisp-engine))
@@include(pipelines/extraction/reload-example.md)@@(defparameter *lib* (stack-wasm:instantiate *engine* (reload-example "clamp8.wasm")))
(defparameter *client* (stack-wasm:instantiate *engine* (reload-example "consumer.wasm") :imports `(("pixels" . (("clamp8" . ,(stack-wasm:instance-export *lib* "clamp8")))))))
(list (length (stack-wasm:write-wasm *helper*)) (stack-wasm:invoke *client* "brighten" '(250)) (stack-wasm:invoke *lib* "clamp8" '(-17)))
```

### Rewrite the original library

An imported function takes index 0. Old indices 0 and 1 change places. The function type remains at type index 0.

```lisp
(defparameter *linked*
  (let ((new-order (cons *index* (remove *index* (loop for i below (length *fns*) collect i)))))
    (labels ((remap (expr)
               (if (consp expr)
                   (if (and (member (car expr) '(call func)) (integerp (second expr)))
                       (list* (car expr) (position (second expr) new-order) (mapcar #'remap (cddr expr)))
                       (mapcar #'remap expr))
                   expr)))
      (stack-wasm:validate-module
        (stack-wasm:wat `(module ,(second *form*)
                         (import "pixels" "clamp8" (func (type 0)))
                         ,@(mapcar #'remap (remove (nth *index* *fns*) (cddr *form*) :test #'eq))))))))
(stack-wasm:write-wasm *linked* :stream (merge-pathnames "linked.wasm" *example*))
(with-open-file (s (merge-pathnames "linked.wat" *example*) :direction :output :if-exists :supersede)
  (write-string (stack-wasm:write-wat *linked*) s))
```

### Compare both consumers and the inlined build

```lisp
(let ((orig (stack-wasm:instantiate *engine* *pixels*))
      (opt (stack-wasm:instantiate *engine* *inline*))
      (linked (stack-wasm:instantiate *engine* (reload-example "linked.wasm") :imports `(("pixels" . (("clamp8" . ,(stack-wasm:instance-export *lib* "clamp8"))))))))
  (loop for x in (append '(-2147483648 2147483647) (loop for n from -32768 to 32767 collect n))
        do (assert (equal (stack-wasm:invoke *lib* "clamp8" (list x)) (list (min 255 (max 0 x)))))
           (dolist (op '("invert" "double_value"))
             (let ((want (stack-wasm:invoke orig op (list x))))
               (dolist (instance (list linked opt *client*))
                 (assert (equal want (stack-wasm:invoke instance op (list x)))))))
        count t))
```

### Where matching stops working

Compare `inline.wat` to `pixels.wat`. There is no call edge in the inlined build. The complete helper expression survives under the shift in double_value. In invert only the inner local.tee subtree still matches. The compiler moved the inversion inside a select and changed a comparison to unsigned. That shared subtree writes a local, so factoring it out requires preserving the local update. Structural matching alone cannot justify the rewrite.

## Using this in a WAT-only agent

Let the host index validated binaries and attach signatures, required imports, effects, possible traps, measured examples and provenance to stable artifact IDs. Keep semantic descriptions separate from mechanically derived facts. A session can receive the selected functions when it starts. For a live session with fixed imports, predeclare a typed dispatcher for each supported signature or inject closed definitions with fresh names. A new module replaces the live instance in repl-backend-wasm. The direct Wasm import in consumer.wat demonstrates linking in a fresh instance.

The discovery service and dispatcher are design suggestions. This example only implements the binary analysis, extraction, linking and checks.
