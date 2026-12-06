# Utsavly Performance & Reliability Test Report (`PERFORMANCE_TEST_REPORT.md`)

## Controlled Test Environment
- **Host**: Local Windows workstation (`http://localhost:4000/api/v1`, `http://localhost:3005`, PostgreSQL 16 in Docker on `localhost:5433`).
- **Tooling**: Node concurrency harness ([perf-benchmark.mjs](file:///c:/Users/Deepak%20Kumar/OneDrive/Documents/Utsavly/apps/api/test/perf-benchmark.mjs)) and Lighthouse `13.7.0` (headless Chrome).
- **Disclaimer**: Local single-node measurements; not representative of scaled multi-node production capacity.

## Load & Concurrency Benchmark Results

### Before Fix (Baseline)
- `inviteApi100` (c=10): `0%` errors, `p50=72.45ms`, `p95=541.24ms`, `67.2 RPS`
- `inviteApi500` (c=25): **`96.6%` errors (483/500)** — blocked by global `THROTTLE_LIMIT=120/min` on `GET /public/invite/:token`!
- `inviteApi1000` (c=40): **`100%` errors (1000/1000)** — blocked by global `THROTTLE_LIMIT=120/min`!
- `webSsrInvite100` (c=10): `0%` errors, `p50=328.72ms`, `p95=661.86ms`
- `rsvpBurst50` (c=50): `0%` errors, `p50=801.3ms`, `p95=988.97ms`

### After Fix (DEF-003 & DEF-002 Applied)
- `inviteApi100` (c=10): `0%` errors (`100/100`), `p50=86.69ms`, `p95=194.66ms`, `p99=285.73ms`, `88.2 RPS`
- `inviteApi500` (c=25): **`0%` errors (`500/500`)**, `p50=212.05ms`, `p95=580.14ms`, `p99=670.06ms`, `96.7 RPS`
- `inviteApi1000` (c=40): **`0%` errors (`1000/1000`)**, `p50=319.84ms`, `p95=1095.15ms`, `p99=1253.56ms`, `87.0 RPS`
- `webSsrInvite100` (c=10): `0%` errors (`100/100`), `p50=355.65ms`, `p95=788.72ms`, `23.8 RPS`
- `rsvpBurst50` (c=50 simultaneous `POST /rsvp`): **`0%` errors (`50/50`)**, `p50=1053.99ms`, `p95=1071.23ms`, `45.6 RPS`

## Lighthouse Web Quality Audits

| Page | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/invite/demo-sharma-family-token` (Before) | 44 | 100 | 100 | 66* | 1.1 s | 6.8 s | 5,020 ms | 0.001 |
| `/invite/demo-sharma-family-token` (After image opt) | **93** | **100** | **100** | 66* | **0.8 s** | **2.6 s** | **210 ms** | **0** |
| `/` (Public Homepage, After) | **90** | **100** | **100** | **100** | **0.8 s** | **3.6 s** | **30 ms** | **0** |

*\*Note: `/invite/[token]` intentionally scores 66 on SEO because private household invitation URLs emit `<meta name="robots" content="noindex, nofollow">`.*

## Backup & Restore Verification
Executed `pg_dump -U postgres utsavly_qa` inside `utsavly-postgres`, restored into a clean `utsavly_restore_test` database via `psql`, verified all `25` public schema tables restored with zero errors, and dropped the temporary restore database.
