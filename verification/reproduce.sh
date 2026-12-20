#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -f tools/verify.sh ]; then
  echo 'Initialize the toolkit with git submodule update --init tools from verification/' >&2
  exit 1
fi
sh tools/verify.sh corpus.json .
node replay.mjs
node audit.mjs
