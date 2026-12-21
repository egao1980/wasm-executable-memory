#!/bin/sh
# Run from anywhere after git submodule update --init.
set -eu
here=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
repo=$(dirname "$here")
tools=$repo/verification/tools
cmd=${1:?choose replay, record, check or compare}
root=${2:?choose an absolute work directory}
case "$root" in /*) ;; *) echo 'Expected an absolute path' >&2; exit 2;; esac
shift 2
cd "$tools"
if [ "$#" -eq 0 ]; then
  # The versioned index contains one quoted identifier per line.
  set -- $(sed -n 's/^ *"\([a-z0-9-]*\)".*/\1/p' "$repo/studies/index.json")
  [ "$#" -eq 27 ]
fi
mkdir -p "$root"
lisp() {
  cl-repo run -- sbcl --dynamic-space-size 4096 --no-userinit --no-sysinit --script "$@"
}
case "$cmd" in
  replay)
    lisp "$here/run.lisp" replay "$repo/studies" "$root/outputs" "$@"
    ;;
  record)
    # Do not inject the recorder in workers using Node's permission model.
    # Those workers cannot read the recorder and must stay isolated.
    mkdir "$root/cases"
    preload=$(node -p 'encodeURIComponent("if(!process.permission)await import("+JSON.stringify(require("node:url").pathToFileURL(process.cwd()+"/capture.mjs").href)+")")')
    for id do
      mkdir "$root/cases/$id"
      WASM_CAPTURE="$root/cases/$id" NODE_OPTIONS="--import=data:text/javascript,$preload" \
        lisp study.lisp replay "$repo/studies" "$root/reference" "$id"
    done
    node v8.mjs prepare "$root/cases" "$@"
    ;;
  check)
    lisp study.lisp check "$root/cases" "$root/check.tsv" "$@"
    ;;
  compare)
    node v8.mjs run "$root/cases" "$@" > "$root/v8.tsv"
    lisp study.lisp bench "$root/cases" "$root/lisp.tsv" "$@"
    sbcl --noinform --no-userinit --no-sysinit --script "$here/compare.lisp" "$root/v8.tsv" "$root/lisp.tsv" > "$root/summary.tsv"
    cat "$root/summary.tsv"
    ;;
  *) echo 'Expected replay, record, check or compare' >&2; exit 2 ;;
esac
