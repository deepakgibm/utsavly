# Utsavly Google Cloud Deployment Report

- **Deployment Date (UTC):** 2026-12-09T13:14:20Z
- **Google Account:** avithemagnate@gmail.com
- **Environment:** production
- **Project / Region:** project-9b8231db-664d-4a43-a7b (number `122704449637`) / asia-south1
- **Image Tag:** `v20261209-183000`
- **Frontend Service:** `utsavly-web` (revision `utsavly-web-00006-c7g`) -> https://utsavly-web-122704449637.asia-south1.run.app
- **Backend Service:** `utsavly-api` (revision `utsavly-api-00005-p4g`) -> https://utsavly-api-122704449637.asia-south1.run.app
- **Canonical Public URL:** https://utsavly-web-122704449637.asia-south1.run.app
- **Cloud SQL Instance:** `utsavly-postgres` (`POSTGRES_16`, `db-f1-micro`, `ZONAL`, 10GB SSD)
- **Cloud Storage Bucket:** `gs://utsavly-media-9b8231db` (Private Regional, uniform access + public access prevention ON)
- **Runtime Identity:** `utsavly-runtime@project-9b8231db-664d-4a43-a7b.iam.gserviceaccount.com`
- **Cloud Build ID:** `a6a50873-8100-40ac-b402-7f8147ded6ab` (`utsavly-api`, `utsavly-migrator`, `utsavly-web`)
- **Migrations:** Applied cleanly via Cloud Run Job `utsavly-migrate` (execution `utsavly-migrate-79svb`, including `20261209120000_v3_invitation_enhancements`)
- **Verification:**
  - `GET /api/health` -> HTTP 200
  - `GET /api/v1/health` -> HTTP 200 `{"status":"ok","service":"utsavly-api"}`
  - `GET /demo` -> HTTP 200
  - `GET /images/couple-hands.jpg` -> HTTP 200
  - `GET /images/ganesh-blessing.jpg` -> HTTP 200
  - `GET /api/docs` -> HTTP 404
  - `verify-docker-stack.mjs` -> 11/11 checks passed against `https://utsavly-web-122704449637.asia-south1.run.app`

## Operations
```powershell
.\deployment\scripts\status.ps1
.\deployment\scripts\rollback.ps1 -Target both
```
