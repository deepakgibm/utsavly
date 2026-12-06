# Utsavly Responsive & Accessibility Test Report (`RESPONSIVE_TEST_REPORT.md`)

## Screen Sizes Tested (Playwright)
All 7 required viewports were verified across `/`, `/templates`, `/pricing`, `/login`, and `/invite/demo-sharma-family-token` with **0 horizontal overflow (`scrollWidth <= innerWidth`)**:
- Small mobile: `320 × 568` — **PASS**
- Standard mobile: `375 × 812` (including full Journey 10 RSVP & reload) — **PASS**
- Large mobile: `430 × 932` — **PASS**
- Tablet: `768 × 1024` — **PASS**
- Laptop: `1366 × 768` — **PASS**
- Desktop: `1440 × 900` — **PASS**
- Large desktop: `1920 × 1080` — **PASS**

## Browser Coverage
- **Chromium (Desktop & Mobile Pixel 7 emulation)**: Executed — **12/12 tests passed**.
- **Microsoft Edge (`msedge` channel)**: Executed guest invitation smoke check — **PASS**.
- **Firefox / Safari**: Not installed in this Windows test environment (documented gap).

## Accessibility Audit (`@axe-core/playwright` WCAG 2.2 AA)
Scanned `/`, `/templates`, `/login`, `/register`, `/invite/demo-sharma-family-token`, `/dashboard`, `/dashboard/designer`, `/dashboard/guests`, `/dashboard/planning`, and `/dashboard/wishlist`:
- **Initial Findings (Fixed in Phase 4)**:
  1. `/dashboard/designer`: `color-contrast` (`2.08:1` -> `3.36:1` on light-theme accent/coral subheadlines against ivory `#FFFDF7`). Fixed in `InvitationRenderer.tsx` and `seed.ts` to use high-contrast primary/text tokens.
  2. `/dashboard/designer`: `scrollable-region-focusable` on the live preview pane. Fixed by adding `tabIndex={0} role="region" aria-label="Invitation live preview"`.
- **Post-Fix Result**: **0 critical or serious WCAG 2.2 AA violations** across all 10 scanned routes on both desktop and mobile projects, and **Lighthouse Accessibility = 100** on `/` and `/invite/demo-sharma-family-token`.
