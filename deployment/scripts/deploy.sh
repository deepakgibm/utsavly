#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$REPO_ROOT"

ENV_FILE="${1:-${REPO_ROOT}/deployment/.env.deploy}"
bash "${SCRIPT_DIR}/validate-config.sh" "$ENV_FILE"

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

STAGE1_STAMP="${REPO_ROOT}/deployment/.runtime/stage1-passed.txt"
if [[ ! -f "$STAGE1_STAMP" ]]; then
  echo "[FAIL] Stage 1 Docker acceptance has not passed yet. Run 'bash deployment/scripts/docker-test.sh' first." >&2
  exit 1
fi

command -v docker >/dev/null || { echo "Docker is required." >&2; exit 1; }
command -v gcloud >/dev/null || { echo "gcloud CLI is required." >&2; exit 1; }

ACTIVE_ACCOUNT="$(gcloud auth list --filter='status:ACTIVE' --format='value(account)' | head -n1)"
[[ -n "$ACTIVE_ACCOUNT" ]] || { echo "Run 'gcloud auth login' first." >&2; exit 1; }

gcloud config set project "$GCP_PROJECT_ID" >/dev/null
BILLING="$(gcloud billing projects describe "$GCP_PROJECT_ID" --format='value(billingEnabled)')"
[[ "$BILLING" == "True" ]] || { echo "Billing is not enabled on $GCP_PROJECT_ID." >&2; exit 1; }

DB_TIER="db-f1-micro"
DB_AVAIL="ZONAL"
DB_DISK=10
if [[ "$DB_TIER_PROFILE" == "production" ]]; then
  DB_TIER="db-custom-1-3840"
  DB_DISK=20
  if [[ "${DB_ENABLE_HA:-false}" == "true" ]]; then
    DB_AVAIL="REGIONAL"
  fi
fi

echo "=== Proposed Google Cloud Resources ($GCP_PROJECT_ID / $GCP_REGION) ==="
echo "  Services : $FRONTEND_SERVICE ($FRONTEND_MEMORY), $BACKEND_SERVICE ($BACKEND_MEMORY)"
echo "  Cloud SQL: $DB_INSTANCE ($DB_TIER, $DB_AVAIL, ${DB_DISK}GB SSD)"
echo "  Storage  : gs://$GCS_BUCKET_NAME (Private)"
read -r -p "Type DEPLOY to approve provisioning & deployment: " APPROVAL
[[ "$APPROVAL" == "DEPLOY" ]] || { echo "Cancelled."; exit 0; }

gcloud services enable \
  run.googleapis.com sqladmin.googleapis.com secretmanager.googleapis.com \
  artifactregistry.googleapis.com storage.googleapis.com iam.googleapis.com \
  cloudbilling.googleapis.com billingbudgets.googleapis.com --project="$GCP_PROJECT_ID"

gcloud artifacts repositories describe "$ARTIFACT_REPOSITORY" --location="$GCP_REGION" --project="$GCP_PROJECT_ID" >/dev/null 2>&1 || \
  gcloud artifacts repositories create "$ARTIFACT_REPOSITORY" --repository-format=docker --location="$GCP_REGION" --project="$GCP_PROJECT_ID"

gcloud storage buckets describe "gs://${GCS_BUCKET_NAME}" --project="$GCP_PROJECT_ID" >/dev/null 2>&1 || \
  gcloud storage buckets create "gs://${GCS_BUCKET_NAME}" --project="$GCP_PROJECT_ID" --location="$GCP_REGION" --uniform-bucket-level-access --public-access-prevention

SA_EMAIL="${RUNTIME_SERVICE_ACCOUNT}@${GCP_PROJECT_ID}.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA_EMAIL" --project="$GCP_PROJECT_ID" >/dev/null 2>&1 || \
  gcloud iam service-accounts create "$RUNTIME_SERVICE_ACCOUNT" --project="$GCP_PROJECT_ID" --display-name="Utsavly Runtime SA"

gcloud projects add-iam-policy-binding "$GCP_PROJECT_ID" --member="serviceAccount:${SA_EMAIL}" --role="roles/cloudsql.client" >/dev/null
gcloud storage buckets add-iam-policy-binding "gs://${GCS_BUCKET_NAME}" --member="serviceAccount:${SA_EMAIL}" --role="roles/storage.objectAdmin" >/dev/null

if ! gcloud sql instances describe "$DB_INSTANCE" --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  gcloud sql instances create "$DB_INSTANCE" --project="$GCP_PROJECT_ID" --database-version=POSTGRES_16 \
    --region="$GCP_REGION" --tier="$DB_TIER" --availability-type="$DB_AVAIL" --storage-type=SSD --storage-size="$DB_DISK" --storage-auto-increase
fi

CONN_NAME="$(gcloud sql instances describe "$DB_INSTANCE" --project="$GCP_PROJECT_ID" --format='value(connectionName)')"
gcloud sql databases describe "$DB_NAME" --instance="$DB_INSTANCE" --project="$GCP_PROJECT_ID" >/dev/null 2>&1 || \
  gcloud sql databases create "$DB_NAME" --instance="$DB_INSTANCE" --project="$GCP_PROJECT_ID"

ensure_secret() {
  local name="$1" val="$2"
  gcloud secrets describe "$name" --project="$GCP_PROJECT_ID" >/dev/null 2>&1 || \
    gcloud secrets create "$name" --project="$GCP_PROJECT_ID" --replication-policy=automatic >/dev/null
  if [[ -z "$(gcloud secrets versions list "$name" --project="$GCP_PROJECT_ID" --filter='state=ENABLED' --format='value(name)' 2>/dev/null)" || -n "$val" ]]; then
    local payload="${val:-$(openssl rand -hex 32)}"
    printf '%s' "$payload" | gcloud secrets versions add "$name" --project="$GCP_PROJECT_ID" --data-file=- >/dev/null
  fi
  gcloud secrets add-iam-policy-binding "$name" --project="$GCP_PROJECT_ID" --member="serviceAccount:${SA_EMAIL}" --role="roles/secretmanager.secretAccessor" >/dev/null
}

DB_PASS="$(gcloud secrets versions access latest --secret=utsavly-db-password --project="$GCP_PROJECT_ID" 2>/dev/null || true)"
if [[ -z "$DB_PASS" ]]; then
  DB_PASS="$(openssl rand -hex 24)"
  ensure_secret "utsavly-db-password" "$DB_PASS"
else
  ensure_secret "utsavly-db-password" ""
fi

if [[ -z "$(gcloud sql users list --instance="$DB_INSTANCE" --project="$GCP_PROJECT_ID" --filter="name=${DB_USER}" --format='value(name)')" ]]; then
  gcloud sql users create "$DB_USER" --instance="$DB_INSTANCE" --project="$GCP_PROJECT_ID" --password="$DB_PASS"
fi

DB_URL="postgresql://${DB_USER}:${DB_PASS}@localhost/${DB_NAME}?host=/cloudsql/${CONN_NAME}&schema=public"
ensure_secret "utsavly-database-url" "$DB_URL"
ensure_secret "utsavly-jwt-access" ""
ensure_secret "utsavly-jwt-refresh" ""
ensure_secret "utsavly-invite-pepper" ""
ensure_secret "utsavly-csrf-secret" ""

GIT_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo 'nogit')"
TAG="v$(date -u +%Y%m%d-%H%M%S)-${GIT_SHA}"
REG="${GCP_REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/${ARTIFACT_REPOSITORY}"
API_IMG="${REG}/utsavly-api:${TAG}"
MIG_IMG="${REG}/utsavly-migrator:${TAG}"
WEB_IMG="${REG}/utsavly-web:${TAG}"

gcloud auth configure-docker "${GCP_REGION}-docker.pkg.dev" --quiet
docker build --platform linux/amd64 -f apps/api/Dockerfile --target runner -t "$API_IMG" .
docker build --platform linux/amd64 -f apps/api/Dockerfile --target migrator -t "$MIG_IMG" .
docker build --platform linux/amd64 -f apps/web/Dockerfile -t "$WEB_IMG" .
docker push "$API_IMG"
docker push "$MIG_IMG"
docker push "$WEB_IMG"

MIG_JOB="${MIGRATION_JOB:-utsavly-migrate}"
MIG_CMD="npx --no-install prisma migrate deploy --schema=apps/api/prisma/schema.prisma && node apps/api/dist/prisma/seed-reference.js"
if gcloud run jobs describe "$MIG_JOB" --region="$GCP_REGION" --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  gcloud run jobs update "$MIG_JOB" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --image="$MIG_IMG" --service-account="$SA_EMAIL" --set-cloudsql-instances="$CONN_NAME" --set-secrets="DATABASE_URL=utsavly-database-url:latest" --command="sh" --args="-c,${MIG_CMD}"
else
  gcloud run jobs create "$MIG_JOB" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --image="$MIG_IMG" --service-account="$SA_EMAIL" --set-cloudsql-instances="$CONN_NAME" --set-secrets="DATABASE_URL=utsavly-database-url:latest" --command="sh" --args="-c,${MIG_CMD}" --max-retries=0
fi
gcloud run jobs execute "$MIG_JOB" --region="$GCP_REGION" --project="$GCP_PROJECT_ID" --wait

gcloud run deploy "$BACKEND_SERVICE" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --image="$API_IMG" --platform=managed --allow-unauthenticated --port=4000 \
  --cpu="$BACKEND_CPU" --memory="$BACKEND_MEMORY" --min-instances="$MIN_INSTANCES" --max-instances="$MAX_INSTANCES" --service-account="$SA_EMAIL" --add-cloudsql-instances="$CONN_NAME" \
  --set-env-vars="NODE_ENV=production,DEPLOY_ENV=${DEPLOY_ENV},STORAGE_DRIVER=gcs,GCS_BUCKET_NAME=${GCS_BUCKET_NAME},ENABLE_SWAGGER=false,EMAIL_PROVIDER=console,WHATSAPP_PROVIDER=none,FIREBASE_PROJECT_ID=${GCP_PROJECT_ID}" \
  --set-secrets="DATABASE_URL=utsavly-database-url:latest,JWT_ACCESS_SECRET=utsavly-jwt-access:latest,JWT_REFRESH_SECRET=utsavly-jwt-refresh:latest,INVITE_TOKEN_PEPPER=utsavly-invite-pepper:latest,CSRF_COOKIE_SECRET=utsavly-csrf-secret:latest"

API_URL="$(gcloud run services describe "$BACKEND_SERVICE" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --format='value(status.url)')"
gcloud run deploy "$FRONTEND_SERVICE" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --image="$WEB_IMG" --platform=managed --allow-unauthenticated --port=3000 \
  --cpu="$FRONTEND_CPU" --memory="$FRONTEND_MEMORY" --min-instances="$MIN_INSTANCES" --max-instances="$MAX_INSTANCES" --service-account="$SA_EMAIL" \
  --set-env-vars="NODE_ENV=production,HOSTNAME=0.0.0.0,API_URL=${API_URL},INTERNAL_API_URL=${API_URL},NEXT_PUBLIC_API_URL=/api/v1"

WEB_URL="$(gcloud run services describe "$FRONTEND_SERVICE" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --format='value(status.url)')"
BARE_DOMAIN="$(printf '%s' "${CUSTOM_DOMAIN:-}" | sed -E 's|^https?://||; s|/.*$||; s|\.$||' | tr '[:upper:]' '[:lower:]')"
if [[ -z "$BARE_DOMAIN" ]]; then
  CANONICAL_PUBLIC_URL="$WEB_URL"
  CORS_ORIGINS="$WEB_URL"
elif [[ "$BARE_DOMAIN" == www.* ]]; then
  APEX_DOMAIN="${BARE_DOMAIN#www.}"
  CANONICAL_PUBLIC_URL="https://${BARE_DOMAIN}"
  CORS_ORIGINS="https://${BARE_DOMAIN},https://${APEX_DOMAIN}"
else
  CANONICAL_PUBLIC_URL="https://${BARE_DOMAIN}"
  CORS_ORIGINS="https://${BARE_DOMAIN},https://www.${BARE_DOMAIN}"
fi

gcloud run services update "$BACKEND_SERVICE" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --update-env-vars="^@^APP_URL=${CANONICAL_PUBLIC_URL}@PUBLIC_APP_URL=${CANONICAL_PUBLIC_URL}@CORS_ORIGINS=${CORS_ORIGINS}" >/dev/null
FRONTEND_ENV_ARG="^@^APP_URL=${CANONICAL_PUBLIC_URL}@NEXT_PUBLIC_APP_URL=${CANONICAL_PUBLIC_URL}"
for fb_key in FIREBASE_WEB_API_KEY FIREBASE_WEB_AUTH_DOMAIN FIREBASE_WEB_PROJECT_ID FIREBASE_WEB_APP_ID FIREBASE_WEB_MESSAGING_SENDER_ID FIREBASE_WEB_STORAGE_BUCKET; do
  fb_val="${!fb_key:-}"
  if [[ -n "$fb_val" ]]; then
    FRONTEND_ENV_ARG="${FRONTEND_ENV_ARG}@${fb_key}=${fb_val}"
  fi
done
gcloud run services update "$FRONTEND_SERVICE" --project="$GCP_PROJECT_ID" --region="$GCP_REGION" --update-env-vars="$FRONTEND_ENV_ARG" >/dev/null

if [[ -n "$BARE_DOMAIN" ]] && ! gcloud beta run domain-mappings describe --domain="$BARE_DOMAIN" --region="$GCP_REGION" --project="$GCP_PROJECT_ID" >/dev/null 2>&1; then
  echo "[WARN] No Cloud Run domain mapping found for '$BARE_DOMAIN' in $GCP_REGION. Map '$BARE_DOMAIN' (and 'www.$BARE_DOMAIN') to '$FRONTEND_SERVICE' and update DNS." >&2
fi

curl -fsS "${WEB_URL}/api/health" >/dev/null
curl -fsS "${WEB_URL}/api/v1/health" >/dev/null
node deployment/scripts/verify-docker-stack.mjs "$WEB_URL"
echo "[OK] Public Website URL: $CANONICAL_PUBLIC_URL"
