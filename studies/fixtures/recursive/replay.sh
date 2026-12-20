#!/bin/sh
set -eu
export XDG_CACHE_HOME="${MAP_CACHE:-$PWD/.build-cache}"
# Resolve pinned systems in an existing cl-repository cache, or use ASDF.
cache="${CL_REPO_SYSTEMS:-$HOME/.local/share/cl-repository/systems}"
paths=
for pin in wasm-protocol/0.18.0 wasm-backend-lisp/0.10.0 \
    logic-protocol/0.8.0 logic-backend-datalog/0.8.0 \
    atomic-protocol/0.2.0 concurrency-protocol/0.2.0 encoding-protocol/0.16.0 \
    babel/0.5.0 alexandria/1.0.1 trivial-features/1.0.1; do
  if [ -d "$cache/$pin" ]; then paths="$paths$cache/$pin/:"; fi
done
if [ -n "$paths" ] && [ -z "${CL_SOURCE_REGISTRY-}" ]; then export CL_SOURCE_REGISTRY="$paths"; fi

test -f RECURSION.md
check_files() {
  shasum -a 256 -c "$1" >/dev/null
}
build_stage() {
  export RECURSIVE_STAGE="$1"
  awk '
    FNR==1 {on=0}
    FILENAME=="engine/BUILD.md" && /^## Experiment/ {fixtures=1}
    FILENAME=="engine/BUILD.md" && /^\(defun disc-make / {maker=1}
    FILENAME=="engine/BUILD.md" && /^\(defun disc-requests/ {maker=0}
    /^```lisp$/ {on=1; next}
    /^```$/ {on=0; next}
    on && (FILENAME=="RECURSION.md" || !fixtures || maker) {print}
  ' engine/BUILD.md RECURSION.md | sbcl --script /dev/stdin
}
(cd seed && check_files ../checks/seed.sha256 && node verify.mjs)
for r in 1 2 3 4; do
  build_stage "$r"
  check_files tasks.sha256
  node gate.mjs "$r"
  check_files "checks/pass$r.sha256"
done
build_stage 5
node holdout.mjs
check_files checks/holdout.sha256
for d in 1 2 3; do
  build_stage "$((5+d))"
  node job.mjs "$d"
  check_files "checks/job$d.sha256"
done
check_files repeat.sha256
echo "Rebuild and verification passed."
