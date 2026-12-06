# Utsavly — Stage 1 Docker Acceptance Test Report

**Test Date:** 2026-12-03  
**Environment:** Isolated Docker Compose Stack (`docker-compose.test.yml`, project `utsavly-stage1`, `http://localhost:13000`)  
**Developer Database Protection:** Verified untouched (`utsavly-postgres` on `5433` remained isolated on its own volume `utsavly_pg_data`).

---

## 1. Stage 1 Failures Found, Root Causes Fixed & Regression Verification

| Issue Discovered During Stage 1 | Root Cause | Fix Applied | Regression Verification |
|---|---|---|---|
| BuildKit `invalid file request` on Windows OneDrive | OneDrive Files On-Demand marks untouched workspace files as `ReparsePoint` stubs unsupported by BuildKit context transfer | Added clean context staging (`robocopy` excluding `node_modules`, `.next`, `dist`, `.env`, `.git`) in `docker-test.ps1` & `deploy.ps1` plus `**/.env*` in `.dockerignore` | Context transferred cleanly (`797 KB` API / `1.74 MB` Web) with zero errors |
| `apps/web` `next build` failed (`TypeError: Cannot read properties of null (reading '1')` in `next/font/google`) | `next/font/google` performs live build-time fetches/parsing of Google Fonts inside minimal containers | Replaced `next/font/google` with deterministic CSS custom properties (`--font-cormorant`, `--font-jakarta`) in `globals.css` + `<link>` stylesheet in `layout.tsx`, plus `ca-certificates` in `apps/web/Dockerfile` | `utsavly-stage1-web-test` built cleanly and rendered typography across all 14 Playwright tests |
| `seed.js` skipped demo fixtures inside `migrate-test` | `apps/api/Dockerfile` inherits `NODE_ENV=production`, where `seed.ts` guards against inserting demo accounts | Kept `NODE_ENV=production` safety guard (`seed-reference.ts` for production) and explicitly set `NODE_ENV=test` on `migrate-test` in `docker-compose.test.yml` | All 14 Playwright tests (including demo host login & `/invite/demo-sharma-family-token`) passed |
| `migrator` layer bloat + duplicate `chown -R` overhead | `migrator` inherited full `builder` `node_modules` and `chown -R` duplicated layers in OverlayFS | Switched to `COPY --chown=node:node` and lean `runner` + Prisma CLI copy (`migrator`) + trimmed frontend packages from `prod-deps` | `migrate-test`, `api-test`, and `web-test` built and exported cleanly |

---

## 2. Functional, Security & Container Acceptance Test Matrix

All checks executed after final edits (`task-1190`, stamp `PASSED 2026-12-03T23:18:43.5261606+05:30`):

| # | Test Case / Journey | Result | Verified Evidence |
|---|---|---|---|
| 1 | Frontend startup & `/api/health` | **PASS** | `{"status":"ok","service":"utsavly-web"}` HTTP 200 on `http://localhost:13000/api/health` |
| 2 | Backend startup & `/api/v1/health` | **PASS** | `{"status":"ok","service":"utsavly-api"}` HTTP 200 proxied at runtime via `middleware.ts` (`http://api-test:4000`) |
| 3 | Database connectivity & clean migrations | **PASS** | `prisma migrate deploy` + `seed.js` succeeded from empty `postgres-test` container (`utsavly_test` DB not exposed on host) |
| 4 | Authentication, refresh rotation & logout | **PASS** | Register Host A & B, rotate refresh token, logout revokes refresh token (`401`), login succeeds |
| 5 | Event creation | **PASS** | `POST /api/v1/events` created `WEDDING` event cleanly |
| 6 | Event editing | **PASS** | `PATCH /api/v1/events/:id` updated event city to `Udaipur` |
| 7 | Invitation theme, crop settings & publish | **PASS** | Saved theme (`floral-garden`), `coverImageSettings` (`focalY: 24`, `zoom: 1.25`), and published snapshot |
| 8 | Guest household creation | **PASS** | Created `Mehta Household` (`maxAttendees: 3`) |
| 9 | Guest invitation token access | **PASS** | `GET /api/v1/public/invite/:token` returned published invitation + cover settings without login |
| 10 | RSVP submission | **PASS** | Submitted 2 adults + 1 child (`ACCEPTED`, HTTP 201) |
| 11 | Household adult & child allowance limits | **PASS** | Submitted 3 adults + 1 child (4 > limit 3) rejected with HTTP 400 |
| 12 | Function & schedule visibility | **PASS** | Published `Sangeet Evening` visible; unpublished `Private Host Rehearsal` excluded from guest payload |
| 13 | Private planning task authorization | **PASS** | Created private task as Host A; verified zero leakage in guest payload and `403` for Host B |
| 14 | Wishlist & pledge without payment | **PASS** | Created gift item and recorded `RESERVED` guest intent (`201`) with zero payment flow |
| 15 | Image uploads & security validation | **PASS** | Rejected invalid `.txt` MIME (`400`); accepted valid PNG upload (`/uploads/events/...png`) and served HTTP 200 |
| 16 | Mobile responsive invitation (`320px–1920px`) | **PASS** | Playwright `14 passed (56.7s)` across `desktop-chromium` & `mobile-chromium` (`designer-photo-editor`, `utsavly`, `qa-journeys-a11y-responsive`, `axe-core` WCAG 2.2 AA, PWA checks) |
| 17 | Event tenant isolation | **PASS** | Unauthenticated (`401`) and unrelated Host B (`403`) blocked across event, household, and planning endpoints |
| 18 | Guest access token revocation | **PASS** | Revoked household token immediately returned HTTP `410 Gone` |
| 19 | Production Swagger disabled | **PASS** | `GET /api/docs` returned HTTP `404` under `NODE_ENV=production` |
| 20 | Container stop & restart persistence | **PASS** | Stopped `web-test`, `api-test`, `postgres-test`; restarted stack; verified DB record (`Udaipur` event + `ACCEPTED` RSVP), revoked token (`410`), and uploaded PNG (`/uploads/...png` HTTP 200) survived intact |

---

## 3. Stage 1 Acceptance Decision

**Stage 1 Status:** **PASSED**  
All container builds, versioned migrations, API security/tenant isolation checks, full Playwright E2E + photo-editor + WCAG accessibility suites (`14/14`), and restart persistence checks succeeded.

**Stage 2 Gate:** Ready for Google Cloud deployment once you:
1. Fill `deployment/.env.deploy` (copied from `deployment/.env.deploy.example`),
2. Install/authenticate `gcloud` CLI (`winget install Google.CloudSDK`, `gcloud auth login`, `gcloud auth application-default login`), and
3. Explicitly approve creating billable Google Cloud resources by running `.\deployment\scripts\deploy.ps1`.
