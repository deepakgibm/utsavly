# Utsavly Google Cloud Deployment Report

- **Deployment Date (UTC):** 2026-12-11T15:43:20Z
- **Google Account:** avithemagnate@gmail.com
- **Environment:** production
- **Project / Region:** project-9b8231db-664d-4a43-a7b (number `122704449637`) / asia-south1
- **Image Tag:** `v20261211-210950-f0b528c`
- **Frontend Service:** `utsavly-web` (revision `utsavly-web-00008-r56`) -> https://utsavly-web-122704449637.asia-south1.run.app (https://utsavly-web-jtsftni7cq-el.a.run.app)
- **Backend Service:** `utsavly-api` (revision `utsavly-api-00008-chd`) -> https://utsavly-api-122704449637.asia-south1.run.app (https://utsavly-api-jtsftni7cq-el.a.run.app)
- **Canonical Public URL:** https://hamarautsav.com
- **Firebase Auth Domain:** `auth.hamarautsav.com`
- **Cloud SQL Instance:** `utsavly-postgres` (`POSTGRES_16`, `db-f1-micro`, `ZONAL`, 10GB SSD)
- **Cloud Storage Bucket:** `gs://utsavly-media-9b8231db` (Private Regional, uniform access + public access prevention ON)
- **Runtime Identity:** `utsavly-runtime@project-9b8231db-664d-4a43-a7b.iam.gserviceaccount.com`
- **Migrations:** Applied cleanly via Cloud Run Job `utsavly-migrate` (execution `utsavly-migrate-zs8gl`)
- **Verification:**
  - `GET /api/health` -> HTTP 200 (`{"status":"ok","service":"utsavly-web"}`)
  - `GET /api/v1/health` -> HTTP 200 (`{"status":"ok","service":"utsavly-api"}`)
  - `GET /api/auth/firebase-config` -> HTTP 200 (`configured: true`, `authDomain: "auth.hamarautsav.com"`)
  - `verify-docker-stack.mjs` -> 11/11 checks passed against `https://utsavly-web-jtsftni7cq-el.a.run.app`

## Operations
```powershell
.\deployment\scripts\status.ps1
.\deployment\scripts\rollback.ps1 -Target both
```
