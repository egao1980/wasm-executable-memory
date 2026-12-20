#!/bin/sh
set -eu
cd "$(dirname "$0")"
node prepare.mjs
cl-repo run -- sbcl --no-userinit --no-sysinit --script run.lisp
node replay.mjs
node audit.mjs
