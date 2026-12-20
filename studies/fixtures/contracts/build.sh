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
if [ "$#" -ne 0 ] && [ "$#" -ne 2 ]; then
  echo 'Usage: sh build.sh [request-stem output-stem]' >&2
  exit 2
fi
export MAP_REQUEST="${1-}" MAP_OUTPUT="${2-}"
if [ "$#" -eq 2 ]; then
  for stem in "$@"; do
    case "$stem" in ''|*[!A-Za-z0-9_-]*) echo 'Use local alphanumeric names with _ or -' >&2; exit 2;; esac
  done
  for stem in "$2" "test-$2"; do
    for extension in wasm wat proof.sexp; do
      if [ -e "$stem.$extension" ]; then echo "Output exists $stem.$extension" >&2; exit 2; fi
    done
  done
fi
test -r BUILD.md && test -r bank/catalog.wasm || exit 2
awk -v custom="$#" '
/^## / {skip=($0=="## Experiment" && custom==2)}
/^```lisp$/ {on=1; next}
/^```$/ {on=0; next}
on && !skip {print}
' BUILD.md | sbcl --script /dev/stdin
