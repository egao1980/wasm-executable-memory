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
   on && (!skip || FILENAME=="CROSS.md") {print}
 ' BASE.md CROSS.md | sbcl --script /dev/stdin
}
(cd challenge && shasum -a 256 -c SHA256SUMS)
mkdir -p apps checks blind bank
(cd frozen && node probe.mjs && cmp previous.json checks/blind.json)
build_stage 6
cmp bank/blind.wasm frozen/bank/blind.wasm
cmp bank/blind.csv frozen/bank/blind.csv
node split.mjs
(cd blind && node match.mjs)
fit() (
 cd blind
 mode="$1"
 shift
 set -- --permission --allow-fs-read=learn.mjs --allow-fs-read=set.json --allow-fs-read='q*.json'
 case "$mode" in
 sample) flag= ;;
 full) flag=--dense; set -- "$@" --allow-fs-read='q*.bin' ;;
 updated) flag=--feedback; set -- "$@" --allow-fs-read=extra.json ;;
 esac
 node "$@" --allow-fs-write="$mode-plain.json" learn.mjs $flag --plain
 set -- "$@" --allow-fs-read=lib.wasm --allow-fs-read=lib.csv
 node "$@" --allow-fs-read=terms.txt --allow-fs-write="$mode-syntax.json" learn.mjs $flag --syntax
 node "$@" --allow-fs-write="$mode-fit.json" learn.mjs $flag
)
fit sample
fit full
node assemble.mjs
build_stage 5
node gate.mjs probe --feedback
fit updated
node assemble.mjs --updated
build_stage 5
node gate.mjs probe
node report.mjs
shasum -a 256 -c checks/gateprobe.sha256 >/dev/null
shasum -a 256 -c repeat.sha256 >/dev/null
node test-demo.mjs
echo "Reproduction passed."
