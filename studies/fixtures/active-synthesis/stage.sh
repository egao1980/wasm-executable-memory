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

set -o pipefail
build_stage() {
 export CROSS_STAGE="$1"
 awk '
   FNR==1 {on=0}
   FILENAME=="BASE.md" && /^## Evaluate the byte/ {skip=1}
   /^```lisp$/ {on=1; next}
   /^```$/ {on=0; next}
   on && (!skip || FILENAME=="CROSS.md" || FILENAME=="PLANNER.md") {print}
 ' BASE.md CROSS.md PLANNER.md | sbcl --script /dev/stdin
}

build_stage "$1"
