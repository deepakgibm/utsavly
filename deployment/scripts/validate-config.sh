#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ENV_FILE="${1:-${REPO_ROOT}/deployment/.env.deploy}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "[FAIL] Missing deployment config file: $ENV_FILE" >&2
  echo "Copy deployment/.env.deploy.example to deployment/.env.deploy and fill your Google Cloud values." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

REQUIRED_KEYS=(
  GCP_PROJECT_ID GCP_REGION DEPLOY_ENV APP_NAME
  FRONTEND_SERVICE BACKEND_SERVICE ARTIFACT_REPOSITORY
  DB_INSTANCE DB_NAME DB_USER DB_TIER_PROFILE
  GCS_BUCKET_NAME RUNTIME_SERVICE_ACCOUNT
  MIN_INSTANCES MAX_INSTANCES FRONTEND_MEMORY BACKEND_MEMORY
  FRONTEND_CPU BACKEND_CPU
)

ERRORS=0
for key in "${REQUIRED_KEYS[@]}"; do
  val="${!key:-}"
  if [[ -z "$val" ]]; then
    echo "  - Missing required key: $key" >&2
    ERRORS=1
  elif [[ "$val" =~ YOUR_|REPLACE_|CHANGE_ME|EXAMPLE ]]; then
    echo "  - Placeholder value still present for $key ($val)" >&2
    ERRORS=1
  fi
done

if [[ ! "${GCP_PROJECT_ID:-}" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]]; then
  echo "  - Invalid GCP_PROJECT_ID format: '${GCP_PROJECT_ID:-}'" >&2
  ERRORS=1
fi

if [[ ! "${GCS_BUCKET_NAME:-}" =~ ^[a-z0-9][a-z0-9._-]{1,61}[a-z0-9]$ ]]; then
  echo "  - Invalid GCS_BUCKET_NAME format: '${GCS_BUCKET_NAME:-}'" >&2
  ERRORS=1
fi

if [[ "${DB_TIER_PROFILE:-}" != "mvp" && "${DB_TIER_PROFILE:-}" != "production" ]]; then
  echo "  - DB_TIER_PROFILE must be 'mvp' or 'production'" >&2
  ERRORS=1
fi

for forbidden in DB_PASSWORD JWT_ACCESS_SECRET JWT_REFRESH_SECRET INVITE_TOKEN_PEPPER GOOGLE_APPLICATION_CREDENTIALS; do
  if [[ -n "${!forbidden:-}" ]]; then
    echo "  - Security violation: '$forbidden' must NOT be stored in .env.deploy" >&2
    ERRORS=1
  fi
done

if [[ "$ERRORS" -ne 0 ]]; then
  echo "[FAIL] deployment/.env.deploy validation failed." >&2
  exit 1
fi

echo "[OK] deployment/.env.deploy validated cleanly (Project: $GCP_PROJECT_ID, Region: $GCP_REGION, DB Profile: $DB_TIER_PROFILE)."
