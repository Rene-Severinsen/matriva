#!/usr/bin/env bash
set -euo pipefail
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$repo_root"
if [ -n "${RESET_CONFIRM:-}" ]; then
  echo "ABORT: QA guide content never accepts reset confirmation." >&2
  exit 1
fi
source "$repo_root/infra/hetzner/qa-runtime-environment.sh"
load_qa_runtime_environment
node tools/prepare-qa-guide-review.mjs "$@"
