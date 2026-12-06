# Utsavly Release Readiness Report (`RELEASE_READINESS_REPORT.md`)

## Final Recommendation: **PASS WITH WARNINGS**

All **21 Release Acceptance Criteria** (Section 27) are verified and passing against isolated PostgreSQL (`utsavly_qa`) and live NestJS/Next.js builds with **zero unresolved P0 or P1 functional or security defects**.

### Release Acceptance Checklist
- [x] New user can register and create two separate events (`app.e2e-spec.ts`, `security-and-workflows.e2e-spec.ts`)
- [x] User A cannot view or modify User B's event or guest list (`security-and-workflows.e2e-spec.ts`)
- [x] Host can create a wedding and at least three functions (`app.e2e-spec.ts`, `security-and-workflows.e2e-spec.ts`)
- [x] Host can publish an invitation (and unpublished drafts remain hidden until republish)
- [x] Host can generate a household-specific invitation link
- [x] Guest can open the invitation on mobile without signing in (`utsavly.spec.ts`, `qa-journeys-a11y-responsive.spec.ts`)
- [x] Guest can RSVP 2 adults + 1 child
- [x] Host sees correct adult, child and total attendee counts
- [x] Guest cannot exceed household capacity (including 50-request concurrency burst)
- [x] Guest cannot access another household's invitation
- [x] Host can create private tasks by function and category
- [x] Guest cannot access private planning information
- [x] Host can publish a gift wishlist
- [x] Guest can reserve or pledge without payment processing
- [x] Host can export RSVP data (with CSV formula injection protection)
- [x] Host can revoke a guest invitation token
- [x] Main workflows have automated regression tests
- [x] Desktop and mobile layouts have been tested (`320×568` through `1920×1080`)
- [x] No unresolved P0 or P1 security defects
- [x] No unresolved P0 or P1 functional defects
- [x] Production build completes successfully (`nest build` & `next build`)

### Documented Warnings / Non-Critical Scope Boundaries
1. **External Notification Delivery**: Email (`console`) and WhatsApp (`wa.me` deep links) ran in local test adapter mode; live SMTP/WhatsApp Cloud API delivery remains unverified until production credentials are configured.
2. **Browser Coverage**: Verified on Desktop Chromium, Mobile Chromium (`Pixel 7`), and Microsoft Edge; Firefox and Safari were not installed in this Windows environment.
3. **Production Dependency Advisories**: `npm audit --omit=dev` flags `20` advisories (`next@15.1.6`, `multer@1.4.5-lts.2`, `zod <4.6.6`); upgrading to patched versions before public production rollout is recommended.
