#!/bin/sh
set -eu
shasum -a 256 -c design.sha256
(cd challenge && shasum -a 256 -c SHA256SUMS)
sh stage.sh 6
cmp bank/blind.wasm blind/lib.wasm
node experiment.mjs
node link.mjs
sh stage.sh 5
node gate.mjs probe
node report.mjs
node prepare.mjs
sh stage.sh 7
node runtime.mjs
node search.mjs
node demo.mjs
shasum -a 256 -c checks/gateprobe.sha256 >/dev/null
shasum -a 256 -c repeat.sha256 >/dev/null
echo 'All recorded outputs reproduced.'
