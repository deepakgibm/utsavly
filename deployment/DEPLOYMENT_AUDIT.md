# Utsavly — Repository & Deployment Architecture Audit

**Audit Date:** 2026-12-03  
**Target Platform:** Local Docker Compose (Stage 1) -> Google Cloud Run + Cloud SQL + Cloud Storage (`asia-south1`, Mumbai) (Stage 2)

---

## 1. Existing Repository & Application Architecture

Utsavly is an npm-workspaces TypeScript monorepo organized as a clean modular-monolith backend paired with a responsive Next.js PWA frontend and shared contracts package:

| Workspace | Framework & Version | Role | Default Dev Port |
|---|---|---|---|
| `packages/shared` (`@utsavly/shared`) | TypeScript `5.7.2` | Shared domain enums, RBAC permissions, plan limits, event presets, cover photo settings & normalization helpers | Build-time library |
| `apps/api` (`@utsavly/api`) | NestJS `10.4.15` (Express, Helmet, Throttler, Swagger, Class-Validator) | REST API (`/api/v1/*`), JWT auth + refresh rotation, event tenancy/RBAC guards, media uploads, guest token resolution, CSV reports | `4000` |
| `apps/web` (`@utsavly/web`) | Next.js `15.1.6` (App Router), React `19.0.0`, Tailwind CSS `3.4.17` | Marketing pages, Host Dashboard, Invitation Designer + Photo Editor, Admin console, Public Guest Invitation (`/invite/[token]`), PWA shell | `3000` (mapped `3005` in local host `.env`) |

### Service Topology Decision
Frontend and backend are separate deployable Node.js applications (`@utsavly/web` and `@utsavly/api`) with distinct scaling and security boundaries:
- **Docker Compose (Stage 1):** 3 required containers — `postgres` (`postgres:16-alpine`), `api` (`apps/api`), and `web` (`apps/web`), plus an optional/explicit migration profile or startup migration gate.
- **Google Cloud (Stage 2):** 2 separate **Cloud Run** services (`utsavly-web` and `utsavly-api`), 1 **Cloud SQL for PostgreSQL** instance (`utsavly-postgres`), 1 **Cloud Storage** private bucket, **Artifact Registry** (`asia-south1`), and **Secret Manager** — keeping scale-to-zero (`min_instances = 0`) and least-privilege IAM.

---

## 2. Database, ORM & Migration System

- **Database:** PostgreSQL 16 (`utsavly` database)
- **ORM:** Prisma `6.2.1` (`@prisma/client` + `prisma`)
- **Schema:** `apps/api/prisma/schema.prisma` (18 models including `User`, `RefreshToken`, `PlanConfig`, `EventTemplate`, `InvitationTheme`, `Event`, `EventMember`, `InvitationDesign`, `Venue`, `EventFunction`, `GuestHousehold`, `HouseholdMember`, `RSVP`, `FunctionRSVP`, `PlanningCategory`, `PlanningTask`, `GiftItem`, `GiftIntent`, `Announcement`, `MediaAsset`, `Notification`, `AuditLog`, `AbuseReport`)
- **Migrations:** Versioned Prisma SQL migrations under `apps/api/prisma/migrations/`:
  - `20261202145328_init`
  - `20261203141326_add_cover_image_settings`
- **Production Migration Command:** `npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma` (never `prisma db push`, never auto-reset).
- **Seed Script:** `apps/api/prisma/seed.ts` (creates `PlanConfig`, `EventTemplate`, `InvitationTheme`, plus demo host/guest/admin fixtures — suitable for development/test only, whereas production needs reference templates/themes without demo passwords or run once safely).

---

## 3. Authentication, Authorization & Session Architecture

- **Auth Mechanism:** Stateless JWT access tokens (`JWT_ACCESS_SECRET`, default `15m` TTL) sent via `Authorization: Bearer <token>`, paired with opaque refresh tokens (`JWT_REFRESH_SECRET`, default `7d` TTL) rotated on `/api/v1/auth/refresh` and stored as SHA-256 HMAC hashes in `RefreshToken` table (`argon2` password hashing).
- **Frontend Token Storage:** Browser stores `utsavly_access_token` / `utsavly_refresh_token` in `localStorage` (`apps/web/src/lib/api.ts`) for unified web + PWA + future mobile support; Next.js proxies `/api/v1/*` and `/uploads/*` on the same origin to avoid CORS and cross-origin cookie issues.
- **Tenancy & RBAC:**
  - `JwtAuthGuard` + `RolesGuard` (`ADMIN` vs `USER`)
  - `EventAccessGuard` + `@RequireEventPermissions(...)` validating `OWNER` or `ACCEPTED` `EventMember` permissions per `eventId`
  - Public guest routes (`/api/v1/public/invite/:token`, RSVP, wishlist intent) use HMAC-SHA256 hashed 192-bit cryptographic tokens (`INVITE_TOKEN_PEPPER`), reject revoked/expired/unpublished events, and read strictly from `InvitationDesign.publishedSnapshot`.

---

## 4. Media Upload & Storage Architecture

- **Controller / Service:** `apps/api/src/media/media.module.ts` (`POST /api/v1/media/upload`).
- **Validation:** Restricts MIME types to `image/jpeg`, `image/png`, `image/webp`, enforces max size (`UPLOAD_MAX_BYTES`, 5 MB), validates magic-byte signatures (`FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`), and checks event ownership/permissions before saving.
- **Current Drivers:** `STORAGE_DRIVER=local` (writes to `apps/api/uploads` on container disk — ephemeral!) and `s3` (`@aws-sdk/client-s3`).
- **Gap for Google Cloud Run:** Cloud Run containers have ephemeral filesystems, and Google Cloud Storage (`STORAGE_DRIVER=gcs`) is not yet implemented. Adding native `@google-cloud/storage` support with a **private GCS bucket** (`publicAccessPrevention`), Application Default Credentials (attached service account, zero JSON key files), and authenticated/verified backend asset streaming (`/uploads/*`) avoids ephemeral loss while preserving all existing `/uploads/...` URLs and preventing public bucket enumeration.

---

## 5. Environment Variables Inventory

### Backend (`apps/api`)
- `NODE_ENV`, `PORT` (`4000` default; Cloud Run injects `PORT=8080`)
- `DATABASE_URL` (PostgreSQL connection string; supports Cloud SQL Unix socket `?host=/cloudsql/<CONNECTION_NAME>`)
- `APP_URL`, `PUBLIC_APP_URL`, `CORS_ORIGINS`, `CORS_ALLOW_NGROK`
- **Secrets (Secret Manager in Stage 2):** `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `INVITE_TOKEN_PEPPER`, `CSRF_COOKIE_SECRET`, optional `SMTP_PASS`, `WHATSAPP_API_TOKEN`
- `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`
- `STORAGE_DRIVER` (`local` | `s3` | `gcs`), `GCS_BUCKET_NAME`, `S3_*`, `UPLOAD_MAX_BYTES`
- `EMAIL_PROVIDER` (`console` | `smtp`), `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`
- `WHATSAPP_PROVIDER` (`none` | `cloud_api`), `WHATSAPP_PHONE_NUMBER_ID`
- `THROTTLE_TTL_SECONDS`, `THROTTLE_LIMIT`, `ENABLE_SWAGGER`

### Frontend (`apps/web`)
- `NODE_ENV`, `PORT` (`3000` default; Cloud Run injects `PORT=8080`)
- `API_URL` / `INTERNAL_API_URL` (runtime URL of `utsavly-api`: `http://api:4000` in Compose, `https://<api-run-url>` in Cloud Run)
- `NEXT_PUBLIC_API_URL=/api/v1` (relative origin-matched proxy path — zero secret or `localhost` exposure)
- `NEXT_PUBLIC_APP_URL`

---

## 6. External Dependencies Assessment

| Dependency | Actually Required at Runtime? | Audit Finding | Stage 1 / Stage 2 Strategy |
|---|---|---|---|
| PostgreSQL 16 | **Yes (Core)** | Required by all API endpoints and `/api/v1/health` (`SELECT 1`) | Compose `postgres:16-alpine` volume -> Cloud SQL PostgreSQL (`db-f1-micro` MVP or Enterprise) |
| Object Storage | **Yes for persistent uploads** | `local` is ephemeral in Cloud Run | Docker named volume in Compose -> Private GCS bucket (`STORAGE_DRIVER=gcs`) |
| Redis / BullMQ | **No (Optional)** | Listed in `apps/api/package.json` and dev Compose, **zero imports in `apps/api/src`** | Omit from production Docker & Cloud Run (`ENABLE_REDIS=false`) to eliminate unnecessary cost |
| SMTP / Email | **Optional** | `NotificationsService` defaults to `console` (`NOT_CONFIGURED` status) cleanly without SMTP | Works out of the box; optional SMTP secrets supported |
| WhatsApp API | **Optional** | Falls back to `manual_deep_link` (`wa.me`) | Works out of the box with zero external API keys |
| MinIO / Mailpit | **Dev-only** | Not required for runtime in Compose prod or Cloud Run | Replaced by `local`/GCS and `console`/SMTP |

---

## 7. Deployment Risks & Incompatibilities Identified (To Resolve in Phase 2)

1. **Build-time Rewrite Freezing in Next.js (`apps/web/next.config.ts`):** Next.js `rewrites()` freezes `API_URL` into `.next/routes-manifest.json` during `next build`. An image built without `API_URL=https://...run.app` (or built once for both Docker Compose and Cloud Run) would fail to proxy `/api/v1/*` and `/uploads/*` at runtime.
   - **Fix:** Replace static build-time rewrites with dynamic runtime proxy (`apps/web/src/middleware.ts` rewriting `/api/v1/*` and `/uploads/*` at request time from `process.env.API_URL`) and add `GET /api/health` on `apps/web`.
2. **Backend Host Binding & Graceful Shutdown (`apps/api/src/main.ts`):** `app.listen(port)` lacks `'0.0.0.0'` host binding and `app.enableShutdownHooks()` for Cloud Run `SIGTERM` draining.
   - **Fix:** Call `app.enableShutdownHooks()` and `await app.listen(port, '0.0.0.0')`.
3. **Production Secret & Swagger Hardening (`apps/api`):** Hardcoded dev fallback secrets exist in `auth.service.ts`, `jwt.strategy.ts`, `households.module.ts`, and `invitations.module.ts`, and `/api/docs` Swagger UI is enabled unconditionally.
   - **Fix:** Fail fast in `NODE_ENV=production` if `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, or `INVITE_TOKEN_PEPPER` use insecure defaults or length `< 32`; disable Swagger UI in production unless `ENABLE_SWAGGER=true`.
4. **Missing GCS Storage Driver (`apps/api/src/media/media.module.ts`):** Only `local` and `s3` exist.
   - **Fix:** Add `@google-cloud/storage` (`STORAGE_DRIVER=gcs`, ADC auth, private bucket, validated streaming delivery through `/uploads/*` so guest and designer images work securely without public bucket access or expiring URLs).
5. **Existing Host Dev Ports vs Docker Compose:** Host Windows PostgreSQL container `utsavly-postgres` is bound to `localhost:5433` while `docker-compose.yml` was dev-infrastructure only (no `api` or `web` services, no `.dockerignore`, no `Dockerfile`s).
   - **Fix:** Create production multi-stage `apps/api/Dockerfile`, `apps/web/Dockerfile`, `.dockerignore`, and full-stack `docker-compose.yml` / `docker-compose.test.yml` using isolated Compose ports/volumes so developer DB data is never overwritten or reset.
6. **Google Cloud CLI Missing on Host:** `gcloud` is not yet installed on this Windows workstation (`gcloud: NOT_INSTALLED`). Phase 4 scripts and docs will verify `gcloud` and provide exact Windows `winget` installation + auth instructions before Stage 2 runs.
