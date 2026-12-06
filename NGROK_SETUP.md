# Utsavly Local Hosting & ngrok Setup Guide

This guide explains how to run **Utsavly** on your local machine and expose it through a single secure **ngrok HTTPS URL** so collaborators, clients, or guests on completely different laptops, phones, and Wi-Fi networks can access the full application.

---

## 1. Architecture Overview

Utsavly runs three local services:
- **PostgreSQL 16** (`localhost:5433` via Docker, or `5432` default) — **NEVER exposed publicly**
- **NestJS REST API** (`http://127.0.0.1:4000/api/v1`) — internal backend, **not directly exposed**
- **Next.js Web + Reverse Proxy** (`http://localhost:3005`, or `3000` default) — exposed via **one ngrok HTTPS tunnel**

Next.js rewrites (`apps/web/next.config.ts`) proxy `/api/v1/*` and `/uploads/*` internally to `http://127.0.0.1:4000`. Because browser requests use relative `/api/v1`, external visitors never hit `localhost`, encounter zero CORS issues, and experience zero mixed-content HTTP/HTTPS warnings.

---

## 2. Prerequisites

- Node.js 20+ (`v22.21.0` tested) and npm 10+
- Docker Desktop (for `utsavly-postgres`) or a local PostgreSQL 16+ instance
- Free or paid [ngrok](https://ngrok.com/) account

---

## 3. Install ngrok

### Windows 10 / 11
Install via `winget` (recommended) or Chocolatey:
```powershell
winget install ngrok.ngrok
# OR
choco install ngrok
```
Verify installation:
```powershell
ngrok version
```

### macOS
```bash
brew install ngrok/ngrok/ngrok
```

### Linux (Debian / Ubuntu)
```bash
curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc \
  | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null \
  && echo "deb https://ngrok-agent.s3.amazonaws.com buster main" \
  | sudo tee /etc/apt/sources.list.d/ngrok.list \
  && sudo apt update && sudo apt install ngrok
```

---

## 4. Configure Your ngrok Authentication Token

1. Sign up or log in at https://dashboard.ngrok.com/.
2. Navigate to **Your Authtoken** in the ngrok dashboard and copy your personal token.
3. Configure it securely via the ngrok CLI (this writes to your OS user config, **never** into the Git repository):

```powershell
ngrok config add-authtoken <YOUR_NGROK_AUTHTOKEN>
```
Verify the config is valid:
```powershell
ngrok config check
```

> **Never** paste your ngrok authtoken into `.env.example`, source files, or commit history.

---

## 5. Start the Local Database

Start PostgreSQL using Docker Compose (if port `5432` is already in use on your machine, use `5433` matching `.env`):

```powershell
# Default port 5432:
docker compose up -d postgres

# Or custom port 5433 (if 5432 is occupied locally):
$env:POSTGRES_PORT="5433"; docker compose up -d postgres
```

Ensure `.env` exists at the repository root (copy from `.env.example`) and `apps/web/.env.local` has `NEXT_PUBLIC_API_URL=/api/v1`.

If this is a fresh database, apply migrations and seed sample data once:
```powershell
npm run db:migrate
npm run db:seed
```

---

## 6. Start Utsavly Locally (Without ngrok)

### Windows
```bat
scripts\start-local.bat
```
### macOS / Linux / npm
```bash
npm run start:local
# or: ./scripts/start-local.sh
```

This checks dependencies, verifies PostgreSQL connectivity, starts the NestJS API and Next.js Web server (avoiding duplicate processes), and verifies `/api/v1/health`.

---

## 7. Start Utsavly + ngrok Public HTTPS Tunnel

### Windows (One Command)
```bat
scripts\start-ngrok.bat
```
### macOS / Linux / npm
```bash
npm run start:ngrok
# or: ./scripts/start-ngrok.sh
```

The script automatically:
1. Starts PostgreSQL checks, NestJS API (`4000`), and Next.js Web (`3005`).
2. Launches `ngrok http 3005`.
3. Queries the official ngrok local agent API (`http://127.0.0.1:4040/api/tunnels`) to detect the live HTTPS URL.
4. Prints the live URL in the terminal and saves it to `.runtime/public-url.txt` (gitignored).

*(Note: If running from a CI/automated runner where child processes terminate when a shell exits, pass `--hold`: `node scripts/utsavly-ctl.mjs ngrok --hold`.)*

---

## 8. Find, Check, and Share the Public URL

Check live status and refresh `.runtime/public-url.txt` anytime:
```powershell
npm run tunnel:status
```
Or read `.runtime/public-url.txt` (while ngrok is running).

When sharing with someone on another Wi-Fi network:
- Send them the exact `https://...ngrok-free.dev` (or `.ngrok-free.app`) URL.
- Free-tier ngrok shows a one-time ngrok informational warning page on first visit in a browser—they simply click **Visit Site** to enter Utsavly.
- Any invitation link or QR code generated inside `/dashboard/sharing` while accessing Utsavly through the ngrok URL automatically uses that public HTTPS URL.

---

## 9. Stop All Services

### Windows
```bat
scripts\stop-local.bat
```
### macOS / Linux / npm
```bash
npm run stop:local
# or: ./scripts/stop-local.sh
```
This stops `ngrok`, the Next.js Web server, and the NestJS API, and clears `.runtime/public-url.txt`. Your PostgreSQL Docker container data remains safely preserved.

---

## 10. Reserved ngrok Domains

If you have a reserved domain in your ngrok dashboard (available on ngrok free static domain or paid plans):
1. Set `NGROK_DOMAIN="your-reserved-name.ngrok-free.app"` in your local `.env`.
2. Also set `PUBLIC_APP_URL="https://your-reserved-name.ngrok-free.app"` in `.env` if you want share links generated even from `localhost` to use that domain.
3. Run `scripts\start-ngrok.bat` — the script passes `--url=%NGROK_DOMAIN%` automatically.

---

## 11. Why the Public URL Changes on Restart

On ephemeral free-tier tunnels (without `NGROK_DOMAIN`), ngrok assigns a fresh random subdomain each time the ngrok agent starts. Whenever you restart ngrok:
- Run `npm run tunnel:status` (or `scripts\start-ngrok.bat`) to retrieve the new live URL and refresh `.runtime/public-url.txt`.
- Never bookmark or share an old ephemeral URL after stopping ngrok.

---

## 12. Security Precautions

- **Never expose PostgreSQL (`5432`/`5433`), Redis (`6379`), or Swagger directly** — only the Next.js web origin (`3005`) is tunnelled.
- **Keep authentication enabled** — host dashboard and admin routes still require valid JWT credentials, and guest links require cryptographic household tokens.
- **CORS remains restricted** — `apps/api/src/main.ts` allows only configured local origins and `*.ngrok(-free).(app|dev|io)` in `NODE_ENV=development` (`CORS_ALLOW_NGROK=true`). Never enable `CORS_ALLOW_NGROK` in production.
- **Optional Tunnel Basic Auth**: To lock the entire public tunnel behind an extra password prompt during private testing, set `NGROK_BASIC_AUTH="username:strongpassword"` in `.env` before running `scripts\start-ngrok.bat`.

---

## 13. Troubleshooting

- **`ngrok failed to expose an HTTPS tunnel`**: Run `ngrok config add-authtoken <TOKEN>` and check `ngrok config check`. Make sure no other ngrok agent session is consuming your free-tier 1-session limit.
- **`PostgreSQL is not reachable`**: Start Docker Desktop and run `docker compose up -d postgres`.
- **Port `3000` or `3005` already in use**: Update `WEB_PORT` in `.env` and `NEXT_PUBLIC_APP_URL` in `apps/web/.env.local`, then rebuild `apps/web`.
- **API calls fail after changing `.env`**: Rebuild (`npm run build --workspace=@utsavly/web`) and restart with `scripts\stop-local.bat && scripts\start-ngrok.bat`.
