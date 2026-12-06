# Utsavly End-to-End Test Report (`E2E_TEST_REPORT.md`)

## Execution Environment
- **Backend API**: NestJS 10 (`http://localhost:4000/api/v1`)
- **Frontend Web**: Next.js 15 (`http://localhost:3005`)
- **Database**: Isolated PostgreSQL 16 (`utsavly_qa` on `localhost:5433`) and `utsavly` dev DB
- **Browsers**: Playwright Chromium (`desktop-chromium`, `mobile-chromium` Pixel 7), Microsoft Edge (`msedge`)

## Automated Suite Summary

| Suite | Command | Total | Passed | Failed | Skipped | Blocked |
|---|---|---|---|---|---|---|
| Backend Unit Tests | `npm run test:api` | 8 | 8 | 0 | 0 | 0 |
| Backend E2E (`app.e2e-spec.ts` + `security-and-workflows.e2e-spec.ts`) | `npx jest --config apps/api/test/jest-e2e.json --runInBand` | 27 | 27 | 0 | 0 | 0 |
| Browser E2E, Responsive, A11y & PWA (`utsavly.spec.ts` + `qa-journeys-a11y-responsive.spec.ts`) | `npm run test:web` | 12 | 12 | 0 | 0 | 0 |
| Edge Browser Guest Smoke Check | `playwright chromium channel: 'msedge'` | 1 | 1 | 0 | 0 | 0 |
| **Total Automated Assertions/Specs** | — | **48** | **48** | **0** | **0** | **0** |

## Coverage Notes & Unexecuted External/Browser Scope
- **Firefox / Safari**: Not installed on this Windows host environment; Chromium (`desktop-chromium`, `mobile-chromium`) and Microsoft Edge were executed.
- **External Email / SMS / WhatsApp Delivery**: Executed against the local `console` email adapter and `wa.me` link mode; live SMTP/WhatsApp Cloud API delivery remains unverified without external provider credentials.
