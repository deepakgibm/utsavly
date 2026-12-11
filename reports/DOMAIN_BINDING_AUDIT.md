# Domain Binding Audit Report — `hamarautsav.com`

**Audit Date:** 2026-12-11  
**Target Production Domain:** `https://hamarautsav.com`  
**Google Cloud Account Verified:** `avithemagnate@gmail.com`  
**Google Cloud Project:** `project-9b8231db-664d-4a43-a7b` (number `122704449637`, region `asia-south1`)

---

## 1. Executive Summary & Final Verdict

**Final Verdict:** **FAIL** — *Domain configuration and deployment binding are incomplete/misbound.*

### Verified End-to-End Findings
1. **Live Browser Verification (`https://hamarautsav.com`):**
   - `https://hamarautsav.com/` returns `200 OK` and immediately redirects to `https://hamarautsav.com/lander` (`server: openresty`), serving **GoDaddy's free domain parking page** (*"hamarautsav.com is parked free, courtesy of GoDaddy.com."*), **not** Utsavly.
   - `https://hamarautsav.com/login` and `/demo` also redirect to `/lander`.
   - `https://hamarautsav.com/api/health` and `https://hamarautsav.com/api/v1/health` return **`HTTP 404 Not Found`**.
   - `https://www.hamarautsav.com` loads `https://www.hamarautsav.com/lander` (GoDaddy parking page, no `www`-to-apex redirect).
   - `http://hamarautsav.com` timed out after `30000ms` with no HTTP-to-HTTPS redirect observed.
2. **Public DNS (`Resolve-DnsName`):**
   - `hamarautsav.com` SOA: `dns.jomax.net` (GoDaddy DNS).
   - `hamarautsav.com` `A`: `3.33.130.190`, `15.197.148.33` (GoDaddy/AWS Global Accelerator parking IPs — **not** Google Cloud Run or Google Cloud Load Balancer IPs).
   - `hamarautsav.com` `TXT`: `google-site-verification=bA3pcRG5mUPJRWVKYTrOGMpdTk50fXA6k5I61oxmdPs`.
   - `www.hamarautsav.com` `CNAME`: `hamarautsav.com`.
3. **Live Google Cloud Verification (`project-9b8231db-664d-4a43-a7b`, `asia-south1`):**
   - **Domain ownership verification:** `gcloud domains list-user-verified` confirms **`hamarautsav.com` IS user-verified** in `project-9b8231db-664d-4a43-a7b`.
   - **Cloud Run Domain Mappings & Firebase Hosting:**
     - Native Cloud Run `domains.cloudrun.com/v1` API returns **0 domain mappings**, and `POST` returns **`501 UNIMPLEMENTED`: `"Creating domain mappings is not allowed in asia-south1."`** (`compute.googleapis.com` is also disabled).
     - **Firebase Hosting IS already configured** on `project-9b8231db-664d-4a43-a7b` (`https://project-9b8231db-664d-4a43-a7b.web.app`):
       - Active release `1796981099826000` (`2026-12-11T09:24:59.826Z`) rewrites `**` -> Cloud Run `utsavly-web` (`asia-south1`), with no static `index.html` blocking `/`.
       - Custom domains `hamarautsav.com` and `www.hamarautsav.com` (`redirectTarget: hamarautsav.com`) are already registered in Firebase Hosting, currently in **`HOST_MISMATCH`** / **`OWNERSHIP_MISSING`** (`cert.state: CERT_VALIDATING`) because GoDaddy DNS has not been updated yet.
       - Firebase Hosting `requiredDnsUpdates` specifies:
         - **Remove** GoDaddy `A` `15.197.148.33` and `3.33.130.190` on `hamarautsav.com`, and `CNAME` `www` -> `hamarautsav.com`.
         - **Add** `A` `hamarautsav.com` -> `199.36.158.100`, `TXT` `hamarautsav.com` -> `hosting-site=project-9b8231db-664d-4a43-a7b`, and `CNAME` `www.hamarautsav.com` -> `project-9b8231db-664d-4a43-a7b.web.app`.
   - **Live `utsavly-web` (`https://utsavly-web-122704449637.asia-south1.run.app`, deployed `2026-12-09T13:12:46Z`):**
     - `API_URL` & `INTERNAL_API_URL` = `https://utsavly-api-122704449637.asia-south1.run.app`
     - `NEXT_PUBLIC_API_URL` = `/api/v1`
     - `NEXT_PUBLIC_APP_URL` = `https://utsavly-web-122704449637.asia-south1.run.app` *(still `*.run.app`, NOT `https://hamarautsav.com`; `APP_URL` not set)*
   - **Live `utsavly-api` (`https://utsavly-api-122704449637.asia-south1.run.app`, deployed `2026-12-11T05:42:47Z`):**
     - `CORS_ORIGINS` = `https://hamarautsav.com,https://www.hamarautsav.com,https://utsavly-web-122704449637.asia-south1.run.app` *(already includes `hamarautsav.com` and `www.hamarautsav.com`!)*
     - `APP_URL` = `https://utsavly-web-122704449637.asia-south1.run.app` *(still `*.run.app`, NOT `https://hamarautsav.com`)*
     - `PUBLIC_APP_URL` = `https://utsavly-web-122704449637.asia-south1.run.app` *(still `*.run.app`, NOT `https://hamarautsav.com`)*

---

## 2. Verification Matrix

| Check | Expected Configuration | Actual Configuration | Status |
|---|---|---|---|
| Production frontend domain | `hamarautsav.com` | **Live browser:** Serves GoDaddy parking page at `https://hamarautsav.com/lander`. **Live `utsavly-web`:** `NEXT_PUBLIC_APP_URL` is `https://utsavly-web-122704449637.asia-south1.run.app`. **DNS:** `A` `3.33.130.190`, `15.197.148.33`. | **FAIL** |
| WWW redirect | Consistent canonical domain | **Live browser:** `https://www.hamarautsav.com` serves GoDaddy `/lander` without redirecting. **DNS:** `CNAME` -> `hamarautsav.com`. *(Added `www`-to-apex 308 redirect in `apps/web/src/middleware.ts` locally; not yet deployed.)* | **FAIL** |
| HTTPS | Enabled | `https://hamarautsav.com` serves GoDaddy/OpenResty parking page over HTTPS; `http://hamarautsav.com` timed out after `30000ms` with no HTTP->HTTPS redirect. | **FAIL** (`http://` timed out; HTTPS serves parking page) |
| Backend API URL | Production endpoint | **Live `hamarautsav.com`:** `/api/health` and `/api/v1/health` return `404` (GoDaddy parking). **Live `utsavly-web`:** `API_URL=https://utsavly-api-122704449637.asia-south1.run.app`, `NEXT_PUBLIC_API_URL=/api/v1`. | **FAIL** (Live domain) / **PASS** (`utsavly-web` -> `utsavly-api` wiring) |
| CORS origin | Production domain | **Live `utsavly-api`:** `CORS_ORIGINS=https://hamarautsav.com,https://www.hamarautsav.com,https://utsavly-web-122704449637.asia-south1.run.app`. *(Also updated `deploy.ps1` and `deploy.sh` locally to preserve both apex and `www`.)* | **PASS** (Live `utsavly-api` `CORS_ORIGINS`) |
| Authentication redirect | Production domain | **Live `hamarautsav.com/login`:** Serves GoDaddy `/lander`. **Live `utsavly-api`:** `APP_URL=https://utsavly-web-122704449637.asia-south1.run.app` (password reset links in `auth.service.ts:234-238` and invite URLs in `households.module.ts:267` / `rsvp.module.ts:382` still emit `*.run.app` until `APP_URL` & `PUBLIC_APP_URL` are updated). | **FAIL** |
| Google Cloud mapping | Correct service | `hamarautsav.com` is user-verified in `project-9b8231db-664d-4a43-a7b`, **but 0 Cloud Run domain mappings exist** in `asia-south1`, `compute.googleapis.com` is disabled (no LB), and GoDaddy DNS still points to `3.33.130.190` / `15.197.148.33`. | **FAIL** |
| Environment variables | Production values | **Live `utsavly-api`:** `CORS_ORIGINS` includes `hamarautsav.com`, **but `APP_URL` and `PUBLIC_APP_URL` are still `*.run.app`**. **Live `utsavly-web`:** `NEXT_PUBLIC_APP_URL` is still `*.run.app`. **Repo:** Created `deployment/.env.deploy` with `CUSTOM_DOMAIN=hamarautsav.com`. | **PARTIAL** |
| Localhost references | No unintended production references | Live Cloud Run env vars contain zero `localhost` references. Codebase fallbacks (`http://localhost:3000`, `http://localhost:4000`, `http://127.0.0.1:4000`) are only used if env vars are missing; `NODE_ENV=production` guards in `main.ts:55-66` and `api.ts:7-10` prevent leakage. *(Gated ngrok header check in `households.module.ts:270-283` locally.)* | **PASS** (Live GCP env) / **PARTIAL** (Code fallbacks) |
| Old domain references | No unintended references | Prior to local fixes, `utsavly.com` / `utsavly.app` were hardcoded in `apps/web/src/app/dashboard/events/new/page.tsx:359-360`, `apps/web/src/app/dashboard/settings/page.tsx:316`, `apps/web/src/app/dashboard/sharing/page.tsx:70`, and `apps/web/src/lib/calendar.ts:64`. *(Fixed locally via `apps/web/src/lib/app-url.ts`; awaiting redeploy.)* | **FAIL** (Live deployed revision) / **PASS** (Local codebase) |

---

## 3. Verified vs. Inferred Separation

- **Verified via live Google Cloud (`avithemagnate@gmail.com`):**
  - `gcloud domains list-user-verified --project=project-9b8231db-664d-4a43-a7b` -> `hamarautsav.com`
  - `https://asia-south1-run.googleapis.com/apis/domains.cloudrun.com/v1/namespaces/project-9b8231db-664d-4a43-a7b/domainmappings` -> empty (`DomainMappingList` with no `items`)
  - `compute.googleapis.com` -> not enabled in `project-9b8231db-664d-4a43-a7b`
  - `run.googleapis.com` -> not enabled in `hamarautsav-f402e`
  - `gcloud run services describe utsavly-web` & `utsavly-api` -> exact live URLs and env vars recorded above (no secrets inspected/printed)
- **Verified via live browser (`visited_origins: https://hamarautsav.com, https://www.hamarautsav.com`):**
  - GoDaddy parking lander at `/lander`, `/api/health` -> `404`, `/api/v1/health` -> `404`, `http://hamarautsav.com` timed out at `30000ms`.
- **Verified via public DNS (`Resolve-DnsName`):**
  - `hamarautsav.com` `A` -> `3.33.130.190`, `15.197.148.33` (`dns.jomax.net`), `www.hamarautsav.com` `CNAME` -> `hamarautsav.com`.

---

## 4. Direct Answers to Audit Questions

1. **Is the codebase configured for `hamarautsav.com`?**  
   **No prior to local fixes; now fixed locally and awaiting redeploy.** Created `deployment/.env.deploy` (`CUSTOM_DOMAIN=hamarautsav.com`), updated `deploy.ps1` / `deploy.sh`, replaced hardcoded `utsavly.com` / `utsavly.app` strings using `apps/web/src/lib/app-url.ts`, added `www`-to-apex canonical redirect in `apps/web/src/middleware.ts`, and gated ngrok header detection in `apps/api/src/households/households.module.ts`.
2. **Is Google Cloud serving the domain using the intended application?**  
   **No.** `hamarautsav.com` is user-verified in `project-9b8231db-664d-4a43-a7b`, but **zero Cloud Run domain mappings** exist, no Cloud Load Balancer exists, and GoDaddy DNS (`3.33.130.190`, `15.197.148.33`) still serves GoDaddy's parking lander at `/lander`.
3. **Is the frontend communicating with the correct production backend?**  
   `utsavly-web` (`https://utsavly-web-122704449637.asia-south1.run.app`) is wired to `utsavly-api` (`https://utsavly-api-122704449637.asia-south1.run.app`), and live `utsavly-api` already has `hamarautsav.com` + `www.hamarautsav.com` in `CORS_ORIGINS`. However, `hamarautsav.com` traffic does not reach `utsavly-web` yet.
4. **Are any old domains or development URLs still being referenced?**  
   **In live Cloud Run:** `utsavly-api`'s `APP_URL` and `PUBLIC_APP_URL` and `utsavly-web`'s `NEXT_PUBLIC_APP_URL` still point to `https://utsavly-web-122704449637.asia-south1.run.app`, and the deployed `2026-12-09` frontend image still contains the old `utsavly.com` UI hints. **In local repo:** Fixed and awaiting redeploy.
5. **What exact changes remain to complete binding `https://hamarautsav.com`?**  
   1. **Update GoDaddy DNS (`dns.jomax.net`)** to match Firebase Hosting `requiredDnsUpdates` (Firebase Hosting rewrite `** -> utsavly-web` in `asia-south1` and both custom domains are already configured on `project-9b8231db-664d-4a43-a7b`):
      - **Remove:** `A` `hamarautsav.com` -> `15.197.148.33`, `A` `hamarautsav.com` -> `3.33.130.190`, and `CNAME` `www` -> `hamarautsav.com`.
      - **Add:** `A` `hamarautsav.com` -> `199.36.158.100`, `TXT` `hamarautsav.com` -> `hosting-site=project-9b8231db-664d-4a43-a7b`, and `CNAME` `www` -> `project-9b8231db-664d-4a43-a7b.web.app` (keep existing `google-site-verification` TXT).
   2. **Redeploy / update Cloud Run env vars** using `.\deployment\scripts\deploy.ps1` (with `CUSTOM_DOMAIN=hamarautsav.com` in `deployment/.env.deploy`) so `utsavly-web` receives the updated codebase plus `APP_URL=https://hamarautsav.com` / `NEXT_PUBLIC_APP_URL=https://hamarautsav.com`, and `utsavly-api` updates `APP_URL` and `PUBLIC_APP_URL` to `https://hamarautsav.com`.
   3. **Verify live domain** once DNS propagates and Firebase Hosting provisions the SSL certificate (`https://hamarautsav.com`, `https://hamarautsav.com/api/health`, `https://hamarautsav.com/api/v1/health`, and `https://www.hamarautsav.com` -> `https://hamarautsav.com`).
