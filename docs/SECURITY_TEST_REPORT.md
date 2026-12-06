# Utsavly Security Test Report (`SECURITY_TEST_REPORT.md`)

## Summary
All multi-tenant isolation, role-based authorization, cryptographic household token, input validation, and upload security controls were tested against `utsavly_qa` and live servers. **Zero unresolved P0 or P1 security defects remain.**

## Tested Security Controls

| Category | Test Scenarios Executed | Outcome |
|---|---|---|
| **Multi-Tenant Isolation (IDOR/BOLA)** | User B (second owner) & User D (unauthorized) attempted `GET`, `PATCH`, `DELETE`, guest list, RSVP list, CSV export, planning tasks, and wishlist endpoints on User A's Event A1. | **PASS** — All rejected with `403 Forbidden`. |
| **Collaborator Least-Privilege & Revocation** | User C invited with `[MANAGE_GUESTS, VIEW_RSVP_REPORTS]` attempted planning task creation, wishlist creation, and event settings mutation (`403`). After removal, previously allowed guest endpoint returned `403`. | **PASS** — Enforced server-side via `EventAccessGuard`. |
| **Household Token Security & Isolation** | Tokens generated with 24-byte CSPRNG, stored as HMAC-SHA256 (`tokenHash`) + AES-256-GCM (`encryptedToken`). Regenerating token immediately invalidated previous token (`404`); revoking token returned `410 Gone` on both view and RSVP. | **PASS** |
| **Guest Data Minimization** | Verified `/public/invite/:token` excludes host `internalNotes`, private `PlanningTask` items, and other households' names, phones, and emails. | **PASS** |
| **Draft Isolation** | Verified unpublished invitation edits are NOT served to guests until republished (`publishedSnapshot` fix applied for DEF-001). | **PASS** |
| **Injection & Input Validation** | Tested SQLi string in token param (`404`), CSV formula payload `=CMD()` neutralized as `'=CMD()` (DEF-005), malformed UUIDs on `/media/upload` & `/admin/*` return `400` instead of `500` (DEF-004). | **PASS** |
| **File Upload Abuse** | Spoofed PNG magic bytes (`not a real png file`) rejected with `400 Bad Request`; collaborator upload permission checked. | **PASS** |
| **Rate Limiting & Security Headers** | Helmet headers active; `@Throttle` active on auth (`10–15 req/min`) and mutations while allowing `2000 req/min` on read-only guest invite views. | **PASS** |
| **Auth Session Lifecycle** | Argon2 password hashing, refresh token rotation (old token reuse returns `401`), `forgot-password` email-enumeration resistance, `reset-password` revoking active refresh tokens, and client auto-redirect on expired refresh token. | **PASS** |

## Dependency Security Note (`npm audit --omit=dev`)
`npm audit --omit=dev` reported `20` advisories (`4` moderate, `15` high, `1` critical, including `next@15.1.6`, `multer@1.4.5-lts.2`, and `zod <4.6.6` where upgrades span major/minor framework versions). Scheduling routine dependency patching (`next@15.5+`, `multer@2.x`, `zod@4.x`) is recommended prior to public launch.
