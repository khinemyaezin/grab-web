#!/usr/bin/env bash
set -euo pipefail

# Local runner mirroring .github/workflows/ci.yml
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

RUN_INSTALL=false
for arg in "$@"; do
  case "$arg" in
    --install)
      RUN_INSTALL=true
      ;;
    -h|--help)
      echo "Usage: bash scripts/ci.sh [--install]"
      echo "  --install  Run 'pnpm install --frozen-lockfile' before executing CI jobs"
      exit 0
      ;;
    *)
      echo "[ci] Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

run_step() {
  local label="$1"
  shift
  echo ""
  echo "============================================================"
  echo "[ci] $label"
  echo "============================================================"
  "$@"
}

if [ "$RUN_INSTALL" = true ]; then
  run_step "install: pnpm install --frozen-lockfile" pnpm install --frozen-lockfile
fi

# Job 1: Generate Module Federation Types
run_step "types: pnpm mf:types" pnpm mf:types

# Job 2: Code Quality & Type Checks
run_step "quality: pnpm check:mf-types" pnpm check:mf-types
run_step "quality: pnpm lint" pnpm lint
run_step "quality: pnpm format:check" pnpm format:check
run_step "quality: pnpm typecheck" pnpm typecheck
run_step "quality: pnpm typecheck:strict" pnpm typecheck:strict
run_step "quality: pnpm check:hateoas" pnpm check:hateoas
run_step "quality: pnpm check:boundaries" pnpm check:boundaries

# Job 3: Unit & Integration Tests
run_step "test: pnpm test" pnpm test

# Job 4: Build Applications & Packages
run_step "build: MF_DTS=0 pnpm build" env MF_DTS=0 pnpm build

echo ""
echo "[ci] All CI jobs passed."
