#!/bin/sh
# Reconstruct the solver problem from the discovered pairs before reading scores.
set -eu
if [ "$#" -ne 2 ]; then
  echo 'Usage: sh verification/from-study.sh INTERFACE_STUDY NEW_DIRECTORY' >&2
  exit 2
fi
here=$(CDPATH='' cd "$(dirname "$0")" && pwd)
study=$(CDPATH='' cd "$1" && pwd)
mkdir "$2"
cd "$2"
node "$here/extract.mjs" "$study"
cmp corpus.json "$here/corpus.json"
cmp expected.csv "$here/expected.csv"
sh "$here/tools/verify.sh" corpus.json .
node "$here/replay.mjs"
node "$here/audit.mjs"
cmp work/verdicts.csv "$here/results.csv"
cmp work/replay.csv "$here/failures.csv"
cmp counterexamples.json "$here/counterexamples.json"
echo 'PASS verification from regenerated interface pairs'
