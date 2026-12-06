# Utsavly QA Test Plan (`QA_TEST_PLAN.md`)

## 1. Testing Scope
End-to-end verification of the **Utsavly** digital invitations and event management platform across:
- **Backend API (`/api/v1`)**: Authentication, multi-tenant isolation, events, functions, venues, invitation designer & snapshots, households & CSV import/export, guest token security, RSVP capacity & concurrency, planning checklist, atomic gift wishlist reservations, announcements, notifications abstraction, collaborators, reports, and platform administration.
- **Database & Lifecycle**: PostgreSQL schema constraints, migrations, transaction locking, soft deletion, backup/restore (`pg_dump` / `psql`).
- **Frontend & PWA (`apps/web`)**: Public marketing pages, authentication flows, 6-step event creation wizard, visual invitation designer, guest management, sharing & QR codes, RSVP dashboard, planning checklist, gift wishlist, collaborators, settings, admin console, and guest `/invite/[token]` journey.
- **Cross-Cutting Quality**: Multi-viewport responsiveness (`320×568` to `1920×1080`), WCAG 2.2 AA accessibility (`@axe-core/playwright`), security controls (IDOR/BOLA, XSS, SQLi, CSV injection, file upload abuse, secret leakage, rate limiting), Lighthouse web vitals, and controlled load/concurrency testing.

## 2. Architecture Under Test
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, TanStack Query, PWA (`manifest.webmanifest`, `sw.js`, `offline.html`).
- **Backend**: NestJS 10, TypeScript, Prisma ORM, Argon2, Passport JWT + rotating refresh tokens, Helmet, Throttler.
- **Database**: PostgreSQL 16 (`utsavly_qa` isolated test database).

## 3. Isolated Test Environment & Personas
- Separate PostgreSQL database: `utsavly_qa` (`postgresql://postgres:postgres@localhost:5433/utsavly_qa?schema=public`).
- Deterministic test accounts created per isolated run:
  - **User A**: Primary Event Owner (`Event A1` Wedding + `Event A2` Birthday).
  - **User B**: Secondary Event Owner (`Event B1` Anniversary).
  - **User C**: Collaborator invited by User A with restricted permissions.
  - **User D**: Unauthorized registered user with zero event memberships.
  - **Guest A**: Invited household (`maxAttendees: 4`).
  - **Guest B**: Second invited household (`maxAttendees: 2`).
  - **Guest C**: Revoked household invitation token.
- External email/WhatsApp providers run in local `console` / `none` test adapter modes; real external SMS/SMTP/WhatsApp Cloud delivery is explicitly marked unverified without external credentials.

## 4. Phase 1 Inspection Findings (Gaps & Suspect Areas Targeted for Fix & Verification)
1. **P1**: `resolvePublicGuestInvitation` reads mutable draft fields instead of `publishedSnapshot`, leaking unpublished edits onto live guest links before republish.
2. **P1**: `submitGuestRsvp` lacks row-level locking (`FOR UPDATE`) on `GuestHousehold` inside `$transaction`, risking `P2002` unique constraint errors and TOCTOU capacity bypass under concurrent RSVP bursts.
3. **P1**: `submitGuestRsvp` does not enforce `attendeeNamesOptional === false` or `allowAdultsChildren === false` server-side.
4. **P1**: Missing edit modals / publish toggles in Host UI (`functions`, `guests`, `wishlist`, `announcements`, `planning`, `collaborators` permission updates) and missing password reset flow.
5. **P2**: `bulkImportCsv` uses naive comma splitting and lacks malformed-row reporting; CSV exports lack formula-injection (`=`, `+`, `-`, `@`) neutralization.
6. **P2**: Invalid UUID params on `/media/upload` and `/admin/*` endpoints can cause Prisma `P2023` 500 errors instead of `400 BadRequestException`; `DashboardShell` does not automatically redirect when refresh token expires mid-session.

## 5. Test Strategy & Automation Layout
- **Backend Unit Tests**: `apps/api/src/**/*.spec.ts` (Jest)
- **Backend Integration & Security Tests**: `apps/api/test/*.e2e-spec.ts` (Supertest + Jest against `utsavly_qa`)
- **Browser E2E, Responsive & Accessibility Tests**: `apps/web/tests/e2e/**/*.spec.ts` (Playwright + `@axe-core/playwright`)
- **Performance & Backup Verification**: Controlled Node concurrency harness + Lighthouse CLI + `pg_dump`/`psql` restore test.
