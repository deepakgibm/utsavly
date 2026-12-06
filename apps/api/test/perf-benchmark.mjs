import { performance } from 'perf_hooks';

const API_BASE = process.env.API_BASE || 'http://localhost:4000/api/v1';
const WEB_BASE = process.env.WEB_BASE || 'http://localhost:3005';
const INVITE_TOKEN = process.env.INVITE_TOKEN || 'demo-sharma-family-token';

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

async function runPool(totalRequests, concurrency, fn) {
  const latencies = [];
  let errors = 0;
  let completed = 0;
  let nextIdx = 0;
  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= totalRequests) break;
      const t0 = performance.now();
      try {
        const ok = await fn(idx);
        if (!ok) errors++;
      } catch {
        errors++;
      }
      latencies.push(performance.now() - t0);
      completed++;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const totalMs = performance.now() - startedAt;
  latencies.sort((a, b) => a - b);

  return {
    totalRequests,
    concurrency,
    completed,
    errors,
    errorRatePct: Number(((errors / totalRequests) * 100).toFixed(2)),
    totalDurationMs: Number(totalMs.toFixed(1)),
    rps: Number(((totalRequests / totalMs) * 1000).toFixed(1)),
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    maxMs: latencies.length ? Number(latencies[latencies.length - 1].toFixed(2)) : 0,
  };
}

async function main() {
  const results = {};

  results.inviteApi100 = await runPool(100, 10, async () => {
    const r = await fetch(`${API_BASE}/public/invite/${INVITE_TOKEN}`);
    return r.status === 200;
  });

  results.inviteApi500 = await runPool(500, 25, async () => {
    const r = await fetch(`${API_BASE}/public/invite/${INVITE_TOKEN}`);
    return r.status === 200;
  });

  results.inviteApi1000 = await runPool(1000, 40, async () => {
    const r = await fetch(`${API_BASE}/public/invite/${INVITE_TOKEN}`);
    return r.status === 200;
  });

  results.webSsrInvite100 = await runPool(100, 10, async () => {
    const r = await fetch(`${WEB_BASE}/invite/${INVITE_TOKEN}`);
    return r.status === 200;
  });

  results.rsvpBurst50 = await runPool(50, 50, async (idx) => {
    const r = await fetch(`${API_BASE}/public/invite/${INVITE_TOKEN}/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'ACCEPTED',
        adultsCount: idx % 2 === 0 ? 2 : 1,
        childrenCount: 1,
      }),
    });
    return r.status === 200 || r.status === 201;
  });

  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
