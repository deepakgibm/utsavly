# Utsavly — Firebase Google Sign-In & Custom Domain (`auth.hamarautsav.com`) Setup Guide

This guide lists the exact manual DNS, Google Cloud Console OAuth, deployment, and verification steps required to finish binding **`https://hamarautsav.com`** and **`auth.hamarautsav.com`** for Firebase Google Sign-In.

---

## Current Provisioned State (Completed)

- **Firebase Project:** `project-9b8231db-664d-4a43-a7b` (`Utsavly`)
- **Firebase Web App:** `Utsavly Web` (`1:122704449637:web:73ac8cd98b3ed40a44b68c`)
- **Google Sign-In Provider (`google.com`):** Enabled (`clientId`: `122704449637-4bam1g99ajudd0u47chunji4ng82u1ho.apps.googleusercontent.com`)
- **Firebase Auth Authorized Domains:** `localhost`, `hamarautsav.com`, `www.hamarautsav.com`, `auth.hamarautsav.com`, `project-9b8231db-664d-4a43-a7b.web.app`, `project-9b8231db-664d-4a43-a7b.firebaseapp.com`, `utsavly-web-122704449637.asia-south1.run.app`
- **Firebase Hosting (Root Application):** Default site `project-9b8231db-664d-4a43-a7b` (`**` rewrite to Cloud Run `utsavly-web` in `asia-south1`) with `hamarautsav.com` & `www.hamarautsav.com` registered
- **Firebase Hosting (Dedicated Auth Domain):** Site `hamarautsav-auth` (`https://hamarautsav-auth.web.app`) deployed with `auth.hamarautsav.com` registered (`firebase.json`)

---

## Step 1: Update GoDaddy DNS Records (`dns.jomax.net`)

Log in to GoDaddy DNS Management for `hamarautsav.com` and apply these changes:

### A. Root & `www` Application Domain (`hamarautsav.com`)

| Action | Type | Name / Host | Value / Points To |
|---|---|---|---|
| **Remove** | `A` | `@` | `15.197.148.33` |
| **Remove** | `A` | `@` | `3.33.130.190` |
| **Remove** | `CNAME` | `www` | `hamarautsav.com` |
| **Add** | `A` | `@` | `199.36.158.100` |
| **Add** | `TXT` | `@` | `hosting-site=project-9b8231db-664d-4a43-a7b` |
| **Add** | `CNAME` | `www` | `project-9b8231db-664d-4a43-a7b.web.app` |
| *Keep* | `TXT` | `@` | `google-site-verification=bA3pcRG5mUPJRWVKYTrOGMpdTk50fXA6k5I61oxmdPs` |

### B. Branded Auth Domain (`auth.hamarautsav.com`)

| Action | Type | Name / Host | Value / Points To |
|---|---|---|---|
| **Add** | `CNAME` | `auth` | `hamarautsav-auth.web.app` |
| **Add** | `TXT` | `_acme-challenge.auth` | `79KW-CCkxWbM556_yf6UWLdPAoxMS-oHR0KZR1NVgUo` |

---

## Step 2: Verify DNS Propagation & Firebase Hosting SSL

Wait for DNS propagation (usually 5–30 minutes), then confirm in **Firebase Console -> Build -> Hosting**:
- Site **`project-9b8231db-664d-4a43-a7b`**: `hamarautsav.com` and `www.hamarautsav.com` show **Connected** (`HOST_ACTIVE` + active SSL).
- Site **`hamarautsav-auth`**: `auth.hamarautsav.com` shows **Connected** (`HOST_ACTIVE` + active SSL).

You can also check DNS locally in PowerShell:
```powershell
Resolve-DnsName hamarautsav.com -Type A
Resolve-DnsName www.hamarautsav.com -Type CNAME
Resolve-DnsName auth.hamarautsav.com -Type CNAME
```

---

## Step 3: Configure Google Cloud OAuth Client & Branding

Open **Google Cloud Console** (`https://console.cloud.google.com/`) and select project **`project-9b8231db-664d-4a43-a7b`**:

1. **Add Branded Redirect URI (keep existing URIs intact):**
   - Navigate to **APIs & Services -> Credentials** (or **Google Auth Platform -> Clients**).
   - Open OAuth 2.0 Client ID **`122704449637-4bam1g99ajudd0u47chunji4ng82u1ho.apps.googleusercontent.com`**.
   - Under **Authorized JavaScript origins**, ensure these are listed:
     - `https://hamarautsav.com`
     - `https://www.hamarautsav.com`
     - `https://auth.hamarautsav.com`
     - `https://project-9b8231db-664d-4a43-a7b.firebaseapp.com`
     - `http://localhost:3006` (and `http://localhost:3005` for local dev)
   - Under **Authorized redirect URIs**, **add**:
     - `https://auth.hamarautsav.com/__/auth/handler`
   - **Retain** `https://project-9b8231db-664d-4a43-a7b.firebaseapp.com/__/auth/handler` until `auth.hamarautsav.com` is verified end-to-end.
   - Click **Save**.

2. **Configure OAuth Consent Screen / Branding:**
   - Navigate to **Google Auth Platform -> Branding** (or **APIs & Services -> OAuth consent screen**):
     - **App name:** `HamarUtsav`
     - **User support email:** `avithemagnate@gmail.com`
     - **App logo:** Upload official logo from `apps/web/public/icons/utsavly-icon.svg` (converted to PNG/JPG if Console requires raster format).
     - **Application home page:** `https://hamarautsav.com`
     - **Authorized domains:** `hamarautsav.com` (keep `firebaseapp.com` if listed).
     - **Privacy policy & Terms of service links:** Add published `/privacy` and `/terms` routes in `apps/web` before filling these fields (do not enter unpublished URLs).

---

## Step 4: Verify Docker Stage 1 & Deploy to Google Cloud Run

Ensure `deployment/.env.deploy` contains:
- `CUSTOM_DOMAIN=hamarautsav.com`
- `FIREBASE_WEB_AUTH_DOMAIN=auth.hamarautsav.com`
- `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_PROJECT_ID`, `FIREBASE_WEB_APP_ID`, `FIREBASE_WEB_MESSAGING_SENDER_ID`, `FIREBASE_WEB_STORAGE_BUCKET`

Run Stage 1 Docker verification and Stage 2 Cloud Run deployment:
```powershell
# 1. Stage 1 isolated Docker verification
.\deployment\scripts\docker-test.ps1

# 2. Stage 2 Cloud Run migration & deployment (utsavly-api + utsavly-web)
.\deployment\scripts\deploy.ps1
```

*(Note: `deploy.ps1` automatically runs `prisma migrate deploy` via Cloud Run Job `utsavly-migrate` to apply `20261211190000_add_firebase_auth_fields`, sets `FIREBASE_PROJECT_ID` on `utsavly-api`, and sets `APP_URL`, `PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_URL`, `CORS_ORIGINS`, and `FIREBASE_WEB_*` on `utsavly-web`.)*

---

## Step 5: End-to-End Authentication Verification Checklist

Test on both **`http://localhost:3006`** (or `3005`) and **`https://hamarautsav.com`**:

1. Click **Continue with Google** on `/login` and confirm the Google account chooser displays **`auth.hamarautsav.com`** (not `firebaseapp.com`).
2. Sign up with a new Gmail account -> verify PostgreSQL `User` created with `firebaseUid`, `profileImage`, `authProvider = 'GOOGLE'`, and redirect to `/dashboard`.
3. Sign out -> refresh -> verify `/dashboard` redirects to `/login`.
4. Log in again with the same Gmail account -> verify existing `User.id` is preserved and no duplicate user row is created.
5. Sign in with a second Gmail account -> verify isolated workspace/events (cross-tenant access returns `403`).
6. Refresh `/dashboard` while signed in -> verify session persists and user avatar/name/email remain displayed.
7. Test on mobile & desktop browsers and inspect browser DevTools Console/Network for zero `auth/unauthorized-domain`, `redirect_uri_mismatch`, or mixed-content errors.
