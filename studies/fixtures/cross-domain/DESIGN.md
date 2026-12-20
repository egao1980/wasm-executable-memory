# Design fixed before reading selected tasks

Scope is pair-of-bytes to signed i32 per record. Five domains. Three ordered training tasks and two held-out tasks per domain. No domain labels, names, or held-out oracles enter the planner. Record the task set without substitutions. Use the original small-integer Wasm catalog, the previous learned arithmetic and a mined loop for the initial state. Keep eligibility restrictions explicit.

Compare fixed base, training from the target domain alone, training from the other four domains only, and all training. Also measure each source domain alone against each target. Each comparison uses the same held-out requests. Recursively admit training code only after checking it. No held-out task teaches another. Within each condition keep input order stable. Show direct new code cost and whole-program size separately.

1. Contract-guided synthesis. The planner may inspect the mathematical operation tree, including constants. The task is to cover it with stored executable building blocks plus primitive ops. Allow abstractions that replace subexpressions or constants with parameters. Count one primitive or one actual call per new expression operation, inputs and constants free. Tabulate thresholds 1 through 6, with 3 as the primary threshold, and unlimited lowering as a control. Count savings only against the same fixed base. Do not imply semantic discovery from structural compression.
2. Output-only control. Use only observations of a held-out function. Search a bounded generic grammar, with the same constants and limits for each condition. No constants taken from held-out expressions. Use signatures to prune and exhaustively check finalists. Report misses as well as gains.
3. Verify successful implementations on all 65,536 records against independently written oracles. Exercise memory boundaries, actual helper calls and negative examples. Report code size, execution of reused calls and limitations. Do not claim speed without measurements.

The subagent chooses problems independently within the record ABI. No outcome target is required.
