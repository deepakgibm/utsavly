# Utsavly Google Cloud Deployment & Cost Governance Guide

This guide covers deploying Utsavly to **Google Cloud (`asia-south1`, Mumbai)** using two Cloud Run services (`utsavly-web` and `utsavly-api`), Cloud SQL for PostgreSQL, a private Cloud Storage bucket, Artifact Registry, and Secret Manager.

---

## 1. Prerequisites & First-Time Workstation Setup

1. **Docker Desktop** running (verify `docker --version`).
2. **Stage 1 Docker Verification Passed** (`.\deployment\scripts\docker-test.ps1`).
3. **Install Google Cloud CLI (`gcloud`) on Windows 10/11:**
   ```powershell
   winget install Google.CloudSDK
   ```
   *(macOS: `brew install --cask google-cloud-sdk`; Linux: `apt` or Google Cloud SDK tarball.)*
4. **Authenticate Once (ADC + User Account):**
   ```powershell
   gcloud auth login
   gcloud auth application-default login
   ```
   *(No downloadable service account JSON key files are required.)*
5. **Create or Select a Google Cloud Project with Billing Enabled:**
   - Note your Project ID (e.g. `utsavly-prod-2026`).
   - Ensure billing is linked at `https://console.cloud.google.com/billing`.

---

## 2. Configure `deployment/.env.deploy`

Copy the template:
```powershell
Copy-Item deployment\.env.deploy.example deployment\.env.deploy
```

Edit `deployment/.env.deploy` and replace:
- `GCP_PROJECT_ID=YOUR_GOOGLE_CLOUD_PROJECT_ID`
- `GCS_BUCKET_NAME=YOUR_UNIQUE_UTSAVLY_BUCKET_NAME` (globally unique lowercase name, e.g. `utsavly-media-prod-2026`)
- Review `DB_TIER_PROFILE`:
  - `mvp` (default): `db-f1-micro`, 10 GB SSD, single-zone, automated backups (**no Cloud SQL SLA — intended for low-cost MVP**)
  - `production`: `db-custom-1-3840`, 20 GB SSD, PITR, optional `DB_ENABLE_HA=true`

Validate your config locally before deploying:
```powershell
.\deployment\scripts\validate-config.ps1
```

---

## 3. Deploy with One Command

```powershell
.\deployment\scripts\deploy.ps1
```
*(Linux/macOS: `bash deployment/scripts/deploy.sh`)*

The script validates Stage 1, prints every resource and estimated monthly cost, waits for explicit `DEPLOY` confirmation, provisions infrastructure idempotently, generates cryptographic secrets directly into **Secret Manager**, builds `linux/amd64` containers, runs controlled Prisma migrations via **Cloud Run Job**, deploys backend + frontend, verifies live health checks & security smoke tests, and outputs the live `https://...run.app` URL.

---

## 4. Cost Controls & Budget Alerts

1. **Cloud Run (`MIN_INSTANCES=0`, `MAX_INSTANCES=3`):** Scales cleanly to zero when idle; bounded max instances prevent runaway traffic spikes.
2. **Database Tier Selection (`mvp` vs `production`):** Starts on `db-f1-micro` (~INR 750–1,200/month) unless explicitly switched to `production`.
3. **Redis & Cloud CDN Disabled by Default:** `ENABLE_REDIS=false` and `ENABLE_CLOUD_CDN=false` prevent ~$30–60/month fixed baseline charges.
4. **Budget Alerts (50%, 80%, 100%):**
   - Open **Google Cloud Console -> Billing -> Budgets & alerts -> Create Budget**
   - Scope to your Utsavly project, set monthly target (e.g., INR 1,500), configure thresholds at **50%**, **80%**, and **100%**, and subscribe your email.
   - *Important:* Budget alerts notify you via email; they do **not** automatically cap or shut down Cloud SQL / Cloud Run billing.
5. **Artifact Registry Cleanup Policy:** Configure a cleanup rule in Artifact Registry to keep only the 5 most recent tagged revisions of each image so registry storage stays minimal.
6. **Database Backup & Egress Hygiene:** Retention defaults to 7 automated backups; uploaded media is streamed from regional `asia-south1` GCS near Indian users to minimize cross-region egress.

---

## 5. Operations: Status, Rollback, and Teardown

- **Check live URLs & health:**
  ```powershell
  .\deployment\scripts\status.ps1
  ```
- **Roll back a Cloud Run revision (database & GCS untouched):**
  ```powershell
  .\deployment\scripts\rollback.ps1 -Target both
  ```
- **Safe teardown (retains Cloud SQL & Cloud Storage by default):**
  ```powershell
  .\deployment\scripts\destroy.ps1
  ```
- **Optional full teardown (requires typing exact project ID and `PERMANENTLY DELETE DATA`):**
  ```powershell
  .\deployment\scripts\destroy.ps1 -DeletePersistentData
  ```
