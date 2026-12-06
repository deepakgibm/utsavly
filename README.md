# Utsavly — Digital Invitations & Event Management Platform

**Tagline:** *Every celebration, beautifully connected.*

Utsavly is a multi-user digital invitation, guest household management, RSVP, and celebration coordination platform built for Indian weddings and versatile enough for birthdays, anniversaries, engagements, baby showers, housewarmings, corporate galas, and reunions.

---

## Architecture Overview

```
Utsavly/
├── apps/
│   ├── api/          # NestJS + TypeScript + Prisma + PostgreSQL REST API (/api/v1)
│   └── web/          # Next.js App Router + Tailwind CSS + TanStack Query + PWA
├── packages/
│   └── shared/       # Shared TypeScript enums, permissions, plan limits & presets
├── docs/
│   └── IMPLEMENTATION_CHECKLIST.md
├── docker-compose.yml
├── .env.example
└── .github/workflows/ci.yml
```

### Core Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, TanStack Query, Installable PWA (`manifest.webmanifest`, `sw.js`, `offline.html`).
- **Backend:** NestJS 10, TypeScript, Prisma ORM, PostgreSQL, Argon2 password hashing, JWT Access + Rotating Refresh Tokens, Helmet, Throttler rate-limiting, Swagger/OpenAPI (`/api/docs`).
- **Infrastructure:** Docker Compose (`postgres:16`, `redis:7`, `minio` S3-compatible storage, `mailpit` local SMTP testing).

---

## Quick Start (Local Development)

### 1. Environment Configuration
Copy `.env.example` to `.env` at the repository root:

```bash
cp .env.example .env
```

Review `.env` variables:
- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `INVITE_TOKEN_PEPPER`: Strong random secrets (32+ chars).
- `STORAGE_DRIVER`: `local` (validated disk uploads) or `s3` (Cloudflare R2 / AWS S3 / MinIO).
- `EMAIL_PROVIDER`: `console` (dev preview) or `smtp`.
- `WHATSAPP_PROVIDER`: `none` (uses prefilled `wa.me` deep links) or `cloud_api`.

### 2. Start Backing Services with Docker
```bash
docker compose up -d
```

### 3. Install Dependencies, Migrate Database & Seed
```bash
npm install --workspaces --include-workspace-root
npm run build --workspace=@utsavly/shared
npx prisma generate --schema=apps/api/prisma/schema.prisma
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
npm run db:seed
```

### 4. Run Backend & Frontend
```bash
# Terminal 1 — NestJS API (http://localhost:4000/api/v1, Swagger: http://localhost:4000/api/docs)
npm run dev:api

# Terminal 2 — Next.js Web + PWA (http://localhost:3000)
npm run dev:web
```

---

## Testing

```bash
# Backend unit tests
npm run test:api

# Backend E2E integration tests (requires PostgreSQL)
npm run test:api:e2e

# Frontend build
npm run build --workspace=@utsavly/web

# Playwright browser tests (requires running API & Web servers)
npm run test:web
```

---

## External Services Requiring Credentials in Production

1. **PostgreSQL** (`DATABASE_URL`) — Primary relational database.
2. **Cloudflare R2 / AWS S3** (`STORAGE_DRIVER=s3`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL`) — Media storage for invitation covers & photos.
3. **Redis** (`REDIS_URL`) — Optional BullMQ background queue connection.
4. **SMTP / Email Provider** (`EMAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`) — Transactional RSVP & announcement emails.
5. **WhatsApp Cloud API** (`WHATSAPP_PROVIDER=cloud_api`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`) — Optional automated messaging; MVP defaults to host-initiated `wa.me` sharing without pretending delivery confirmation.

---

## Production Deployment Notes

1. Set `NODE_ENV=production` and supply strong unique secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `INVITE_TOKEN_PEPPER`.
2. Run `npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma` before starting the API container.
3. Build all workspaces (`npm run build`).
4. Run `apps/api` behind HTTPS reverse proxy (Nginx / Cloudflare / Railway / Render / Fly.io) and `apps/web` (`next start`).
5. Configure automated daily `pg_dump` backups for PostgreSQL and lifecycle policies for your S3/R2 media bucket.
