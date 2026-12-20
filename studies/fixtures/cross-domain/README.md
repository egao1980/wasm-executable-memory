# Cross-domain transfer in Wasm

Open **demo.html** locally. Choose English or Русский. Select a task and change the input bytes. The page executes the base and cross-domain binaries alongside a traced version. The slider changes the permitted number of new expression operations. It filters recorded synthesis results without rerunning the compiler.

## Main result

With the original bank and examples from the four *other* domains, the planner needed 44 new operations across ten held-out tasks. With only the original bank, it needed 50. Three tasks improved. The 12% reduction came with 54 additional linked bytes (+2.1%). At the prespecified three-operation limit both conditions solved four tasks. Increasing the limit to five yielded eight successes with cross-domain memory against six without it. In the output-only experiment both conditions solved two tasks.

| Training added to the base | New operations | Linked bytes | ≤1 | ≤2 | ≤3 | ≤4 | ≤5 | ≤6 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| None | 50 | 2,596 | 0 | 2 | 4 | 4 | 6 | 7 |
| Same domain | 46 | 2,643 | 0 | 2 | 4 | 5 | 7 | 8 |
| Other domains | 44 | 2,650 | 0 | 2 | 4 | 5 | 8 | 8 |
| All domains | 40 | 2,697 | 0 | 2 | 4 | 6 | 9 | 9 |

Each column of thresholds is out of ten. Unlimited primitive lowering solved all ten in all conditions. The fixed base already includes earlier image and codec knowledge. Other-domain training adds 12 examples per target. Same-domain training adds three. transfer.csv measures single-source experiments with three examples each. Two tasks per domain cannot establish general domain-level effects.

## Which pieces crossed domains?

* **Grid distance, t19.** The warehouse shortage function contributed the operation max(0, a − b). The game winner calculation contributed abs(a − b). Combined twice plus an addition, they compute distance to a rectangle in five operations instead of nine. The trace counted 131,072 calls to each training source over the input cube. The example in apps/m23-t19.wat shows both parameter substitutions.
* **Tiled addressing, t20.** Two parameterized portions of the two-byte UTF-8 decoder use masks, shifts and bitwise union. The grid address calculation reused them, reducing the expression cost from six to five. There were 131,072 calls to the two text-derived helpers in total. See apps/m23-t20.wat.
* **Points to win, t25.** The warehouse shortage fragment clips the remaining score gap to zero, reducing cost from five to four. It ran 65,536 times in apps/m15-t25.wasm.

The total across those three tasks was 458,752 verified calls to helpers learned from other domains. These are transfers of arithmetic and bit manipulation. No complete warehouse, text or scoring application was called to solve a grid task.

## Independent selection and scope

A separate agent chose five domains, three ordered training tasks and two held-out tasks each. It had no access to the planner or memory. It supplied executable reference oracles and expression data in challenge/tasks.mjs. challenge/BRIEF.md defines the semantics, and the selection was frozen with checksums. DESIGN.md records the evaluation plan fixed before reading the tasks. The 25 functions have distinct full truth tables. Only the two-byte input and i32 output interface and permitted operations were specified in advance. Tasks are deliberately small. The learner receives expression data in the guided arm. The evaluation harness uses domain labels and the training split to route data. The planner does not use titles or semantic labels. Previous experiments contributed a loop and initial function catalogs.

## How the compiler works

1. Decode the original 2,209-function Wasm catalog and the 21 learned arithmetic functions in bank/recursive-4.wasm. The restricted pure-integer decoder accepts 1,238 functions. It extracts rooted subexpressions with at least two operations, retaining literals or lifting them into parameters. One proper subtree may also become a parameter. Identical inputs share an argument. Ignore templates with more than four distinct parameters and deduplicate. The original catalog yields 2,375 templates. The prior recursive bank raises this to 2,906. Removing the 21 previous learned functions changed none of the ten primary costs.
2. Compile and independently verify each applicable training application. Across successive training rounds, generalize only expressions from admitted training IDs. The learner uses their verified expression trees. This is supervised reuse. It does not independently infer the tree from the trained application's bytes. Helpers can call earlier helpers. The all-domain snapshot contains 3,055 templates, including 149 new ones. bank/all.tsv records their source, arguments, expression and body. The compiler emits executable Wasm in bank/all.wasm. The fully expanded comparison library is bank/direct.wasm.
3. For a given expression, search matches by exact operator shape and parameter substitution. Minimize the remaining tree cost with dynamic programming and Datalog minima. Charge one per primitive or helper invocation plus argument costs, zero per input or integer literal. A min, max, abs or select counts as one even when lowering needs more Wasm instructions. This is a code construction metric. It does not measure wall time, machine instructions, runtime cost, or a fixed amount of search. Ties prefer direct lowering, then earlier templates.
4. Emit the selected closure, including actual helper functions and calls. The loop uses a recurrence mined from the prior pool, with new memory addressing for the pair-to-word ABI. run(src,dst,n) expects disjoint 2n-byte input and 4n-byte output spans, uses unsigned i64 preflight arithmetic, and returns 1 on success or 0 on refusal. Input records are packed unsigned x,y pairs. Results are little-endian i32. apply(x,y) evaluates a single pair. Wrappers import env.memory. Trace variants also import trace.hit. checks/counts4.csv shows dynamic helper counts. The source column names the training expression from which a helper was generalized. Primitive min/max/abs lowering is excluded from the reuse count.
5. A clean build and a separate instrumented twin must agree with the independent oracle on all 65,536 pairs. Memory snapshots include the entire input and destination. Each clean build also runs 18 boundary and alias tests. A failed gate stops the replay. The split includes 90 training builds, 120 held-out comparisons, 60 learning and recursion checks, 20 controls and 24 observation-only successes. That is 314 builds including repeated conditions, 5,652 boundary checks, and 25 distinct source tasks.

## Does recursive composition matter?

The other-domain expression costs after zero, one, two and three training rounds were 50, 47, 47 and 44. For all domains they were 50, 45, 45 and 40. Of 3,055 stored templates, 118 contain nested helper calls. Only two reference earlier newly trained templates. With recursive calls disabled inside the learned definitions, the final other-domain cost was still 44 and the all-domain cost was still 40. The scoring rule charges the caller one unit either way. The all-domain linked size fell from 2,697 to 2,673 bytes when flattened. The benchmark shows useful parameterization and weak evidence for any extra benefit from nesting. Tests of all 3,055 template implementations against their direct versions passed on 391,040 parameter vectors. These template-level checks are sampled. The record-level tests are exhaustive for the specified byte domain.

## Output-only control

probe.mjs reads only held-out int32 truth tables plus IDs, binary bank/blind.wasm and its function inventory. It does not import the task definitions. The bank holds the 1,238 eligible original functions and 39 training subexpressions, gated by source domain. This arm uses the concrete subexpressions. It does not enumerate arbitrary bindings of all 3,055 generalized templates. Both arms are compared against their own fixed base.

The candidate pool contains inputs, fixed literals, one primitive on two simple arguments, and stored functions in both argument orders, with extra arguments bound to zero. Candidates are deduplicated on 72 probes, retaining support from different domain masks. A further binary primitive can combine two candidates. Absolute value and a conditional with simple branches are also allowed. The search considered 2,118 atoms and 62,802,936 ordered binary candidates across all masks. Signature collisions can discard valid solutions. Every finalist is checked over all 65,536 inputs, compiled and tested again. Search failure is inconclusive outside this grammar.

Every condition found t09 (kit count) and t24 (narrow-loss bonus). For the latter, the planner found a different implementation. It computes (x < y) logically shifted right by ((y − x) arithmetically shifted right by 3). For positive differences 1 to 7 the shift is zero. For 8 to 255 the shift is 1 through 31. At nonpositive differences the left operand is zero. That helper was already available as catalog function 1454.

## Reproduction

Use Node.js 26.15.0 or a compatible release. There are no npm dependencies. From the extracted directory, check the snapshot, run the held-out verification and regenerate the offline report.

```sh
shasum -a 256 -c SHA256SUMS
node gate.mjs 4
node gate.mjs probe
node audit.mjs
node report.mjs
node demo.mjs
```

A full rebuild in a scratch copy uses Bash, SBCL 2.6.11 and the installed cl-stack systems listed in replay.sh. It reads the common Wasm and loop definitions in BASE.md plus the new compiler in CROSS.md. All experiment scripts operate on trusted local inputs. The launcher uses the local cl-repository cache or an existing ASDF source registry. It downloads nothing. It overwrites generated files and verifies deterministic outputs against repeat.sha256.

```sh
bash replay.sh
node demo.mjs
```

Mask bits 1, 2, 4, 8 and 16 identify raster blending, warehouse operations, text processing, grid navigation and scorekeeping. Mask 0 means base, 31 means all domains, and 31 XOR the target bit means other domains. The m prefix identifies guided builds and p identifies observation-only builds. Offsets 100 and 200 in checks/roundaudit.csv denote snapshots after one and two rounds. Offset 300 denotes flattened definitions. Mask 400 excludes the previous recursive bank and 500 uses primitive lowering only. See comparison.csv, transfer.csv and results.json. Browser layout was not inspected. Node exercised 5,120 interactive input combinations and the language and budget controls. Keep notices/ with the binary pool and check original licenses before redistribution.

## Кратко по-русски

Откройте demo.html и нажмите «Русский». Другой агент выбрал 25 задач из пяти областей. Пятнадцать использовались для обучения, десять остались для проверки. Перенос из других областей помог в трёх задачах. Сумма новых операций сократилась с 50 до 44. Размер двоичных модулей вырос на 54 байта. При лимите в три операции обе версии решили четыре задачи, при лимите в пять — шесть и восемь соответственно.

Для расстояния до прямоугольника пригодились расчёт недостачи товара и модуль разности очков. Выражение сократилось с девяти до пяти операций. Каждая реализация проверена на всех 65 536 парах байтов. Когда планировщик видел только входы и выходы, все варианты памяти решили одни и те же две задачи. Дополнительного выигрыша от вложенных вызовов этот опыт не показал.
