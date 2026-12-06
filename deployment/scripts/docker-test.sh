#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$REPO_ROOT"

KEEP_RUNNING=false
if [[ "${1:-}" == "--keep-running" ]]; then
  KEEP_RUNNING=true
fi

PROJECT_NAME="utsavly-stage1"
COMPOSE_FILE="docker-compose.test.yml"

cleanup() {
  if [[ "$KEEP_RUNNING" == "false" ]]; then
    echo "Cleaning up isolated Stage 1 test containers & volumes..."
    docker compose -p "$PROJECT_NAME" -f "$COMPOSE_FILE" down -v --remove-orphans >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "=== Stage 1: Utsavly Docker Acceptance Verification ==="
docker info >/dev/null

echo "[1/5] Building and starting isolated PostgreSQL, Migrator, API, and Web containers..."
docker compose -p "$PROJECT_NAME" -f "$COMPOSE_FILE" up -d --build --wait

echo "[2/5] Checking health endpoints..."
curl -fsS http://localhost:13000/api/health
echo ""
curl -fsS http://localhost:13000/api/v1/health
echo ""

echo "[3/5] Running comprehensive Docker functional & security checks..."
node deployment/scripts/verify-docker-stack.mjs "http://localhost:13000"

echo "[4/5] Running Playwright E2E suite against http://localhost:13000..."
PLAYWRIGHT_BASE_URL="http://localhost:13000" npx playwright test --config=apps/web/playwright.config.ts --workers=2

echo "[5/5] Testing container restart persistence..."
docker compose -p "$PROJECT_NAME" -f "$COMPOSE_FILE" restart postgres-test api-test web-test
sleep 5
node deployment/scripts/verify-docker-stack.mjs --verify-persistence "http://localhost:13000"

mkdir -p deployment/.runtime
date -u +"PASSED %Y-%m-%dT%H:%M:%SZ" > deployment/.runtime/stage1-passed.txt
echo "[OK] Stage 1 Docker verification PASSED."
