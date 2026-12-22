#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="$PWD/.local/bin:/Applications/ChatGPT.app/Contents/Resources:$PATH"
export DB_BACKEND=local
node --import tsx src/ingest/monitor.ts
node scripts/results.mjs
open data/jobs.html
