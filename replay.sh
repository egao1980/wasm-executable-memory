#!/bin/sh
set -eu
sh stage.sh 7
node runtime.mjs
shasum -a 256 -c repeat.sha256
echo "Both image generations reproduced."
