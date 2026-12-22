#!/bin/bash
set -e
cd "$(dirname "$0")"
export PATH="$PWD/.local/bin:/Applications/ChatGPT.app/Contents/Resources:$PATH"
export DB_BACKEND=local
node --import tsx src/ingest/monitor.ts
node --import tsx scripts/results.mjs
if [[ "${1:-}" != "--scheduled" ]]; then open data/jobs.html; fi
