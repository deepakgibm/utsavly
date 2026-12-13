import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_URL_FILE = path.join(ROOT, '.runtime', 'public-url.txt');

async function bypassNgrokInterstitialIfPresent(targetPage) {
  const visitBtn = targetPage.getByRole('button', { name: /Visit Site/i });
  if (await visitBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await Promise.all([
      visitBtn.waitFor({ state: 'detached', timeout: 15000 }).catch(() => {}),
      visitBtn.click(),
    ]);
    await targetPage.waitForLoadState('networkidle');
  }
}

async function verifyBaseUrl(baseUrl, label, isPublicTunnel) {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const failedRequests = [];
  const localhostLeaks = [];
  const mixedContent = [];

  const attachListeners = (targetPage) => {
    targetPage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    targetPage.on('requestfailed', (req) => {
      const errorText = req.failure()?.errorText || 'failed';
      const reqUrl = req.url();
      const isBenignPrefetchAbort =
        errorText === 'net::ERR_ABORTED' &&
        (reqUrl.includes('_rsc=') || reqUrl.includes('/_next/static/chunks/'));
      if (!isBenignPrefetchAbort) {
        failedRequests.push(`${req.method()} ${reqUrl} -> ${errorText}`);
      }
    });
    targetPage.on('response', (res) => {
      const url = res.url();
      if (res.status() >= 400 && (url.includes('/api/v1/') || url.includes('/_next/'))) {
        failedRequests.push(`HTTP ${res.status()} ${url}`);
      }
    });
    targetPage.on('request', (req) => {
      const url = req.url();
      if (isPublicTunnel) {
        if (url.includes('localhost') || url.includes('127.0.0.1')) {
          localhostLeaks.push(url);
        }
        if (url.startsWith('http://')) {
          mixedContent.push(url);
        }
      }
    });
  };
  attachListeners(page);

  // 1. Public Homepage
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  if (isPublicTunnel) await bypassNgrokInterstitialIfPresent(page);
  const heroVisible = await page
    .getByRole('heading', { name: /Your celebrations deserve more than an invitation/i })
    .isVisible();
  if (!heroVisible) throw new Error(`${label}: Homepage hero missing`);

  // 2. Proxied API Health Check through public origin
  const health = await page.evaluate(async () => {
    const r = await fetch('/api/v1/health');
    return { status: r.status, body: await r.json() };
  });
  if (health.status !== 200 || health.body.status !== 'ok') {
    throw new Error(`${label}: /api/v1/health failed: ${JSON.stringify(health)}`);
  }

  // 3. Login as seeded Host & inspect Dashboard
  await page.goto(`${baseUrl}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel(/Email address/i).fill('ananya.kapoor@utsavly.local');
  await page.getByLabel(/^Password/i).fill('HostPassword123!');
  await page.getByRole('button', { name: /Sign In/i }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
  await page.getByRole('heading', { name: /Celebration Overview/i }).waitFor({ timeout: 10000 });

  // 4. Switch to seeded event with households and verify Events, Guests & Sharing
  const switcher = page.locator('#event-switcher');
  await switcher.waitFor({ timeout: 10000 });
  const weddingValue = await switcher
    .locator('option', { hasText: /Rahul & Priya Wedding/i })
    .first()
    .getAttribute('value');
  if (!weddingValue) {
    throw new Error(`${label}: Could not find seeded "Rahul & Priya Wedding" event in #event-switcher`);
  }
  await switcher.selectOption(weddingValue);
  await page.waitForTimeout(400);

  await page.goto(`${baseUrl}/dashboard/events`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /Rahul & Priya Wedding/i }).waitFor({ timeout: 10000 });

  await page.goto(`${baseUrl}/dashboard/guests`, { waitUntil: 'networkidle' });
  await page.getByText(/Sharma Family/i).first().waitFor({ timeout: 10000 });

  await page.goto(`${baseUrl}/dashboard/sharing`, { waitUntil: 'networkidle' });
  const inviteInput = page.getByLabel(/Personal invitation link/i);
  await inviteInput.waitFor({ timeout: 10000 });
  const shareUrl = await inviteInput.inputValue();
  if (isPublicTunnel && !shareUrl.startsWith(baseUrl)) {
    throw new Error(`${label}: Share URL "${shareUrl}" did not use public tunnel origin "${baseUrl}"`);
  }

  // 5. Logout
  await page.getByRole('button', { name: /Sign Out/i }).click();
  await page.waitForURL(/\/login/, { timeout: 10000 });

  // 6. Clean mobile context without login -> Guest Invitation & RSVP
  const mobileCtx = await browser.newContext({
    viewport: { width: 375, height: 812 },
  });
  const mPage = await mobileCtx.newPage();
  attachListeners(mPage);
  await mPage.goto(`${baseUrl}/invite/demo-sharma-family-token`, { waitUntil: 'networkidle' });
  if (isPublicTunnel) await bypassNgrokInterstitialIfPresent(mPage);
  await mPage.getByRole('heading', { name: /RSVP for Sharma Family/i }).waitFor({ timeout: 10000 });

  const mobileOverflow = await mPage.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  if (mobileOverflow) throw new Error(`${label}: Mobile guest invitation has horizontal overflow`);

  await mPage.getByLabel(/Adults attending/i).fill('2');
  await mPage.getByLabel(/Children attending/i).fill('1');
  await mPage.getByRole('button', { name: /Confirm RSVP/i }).click();
  await mPage.getByText(/Your RSVP has been saved/i).waitFor({ timeout: 10000 });

  await mobileCtx.close();
  await context.close();
  await browser.close();

  if (localhostLeaks.length > 0) {
    throw new Error(`${label}: External browser requested localhost URLs: ${localhostLeaks.join(', ')}`);
  }
  if (mixedContent.length > 0) {
    throw new Error(`${label}: Mixed-content HTTP requests detected: ${mixedContent.join(', ')}`);
  }
  if (failedRequests.length > 0) {
    throw new Error(`${label}: Failed requests detected: ${failedRequests.join(', ')}`);
  }

  return {
    label,
    baseUrl,
    healthStatus: health.status,
    shareUrlExample: shareUrl,
    mobileOverflow,
    consoleErrorCount: consoleErrors.length,
    consoleErrors,
    localhostLeaks: localhostLeaks.length,
    mixedContent: mixedContent.length,
    failedRequests: failedRequests.length,
  };
}

async function main() {
  const webPort = Number(process.env.WEB_PORT || 3005);
  const localRes = await verifyBaseUrl(`http://localhost:${webPort}`, 'local', false);
  const results = [localRes];

  if (fs.existsSync(PUBLIC_URL_FILE)) {
    const publicUrl = fs.readFileSync(PUBLIC_URL_FILE, 'utf8').trim();
    if (publicUrl.startsWith('https://')) {
      const pubRes = await verifyBaseUrl(publicUrl, 'public-ngrok', true);
      results.push(pubRes);
    }
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
