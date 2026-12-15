import { expect, test } from '@playwright/test';

function createTinyWavBuffer(durationSec = 1.2): Buffer {
  const sr = 8000;
  const numSamples = Math.floor(sr * durationSec);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * 440 * i) / sr) * 6000);
    buf.writeInt16LE(sample, 44 + i * 2);
  }
  return buf;
}

test.describe('Hamara Utsav Background Music Experience', () => {
  test.describe.configure({ mode: 'serial' });

  test('Host configures library/upload music, rejects streaming links, and guest plays continuously without restarting', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.addInitScript(() => {
      const injectScrollOverride = () => {
        if (!document.head) return;
        const style = document.createElement('style');
        style.textContent = 'html { scroll-behavior: auto !important; }';
        document.head.appendChild(style);
      };
      if (document.head) {
        injectScrollOverride();
      } else {
        document.addEventListener('DOMContentLoaded', injectScrollOverride);
      }
      const stats = {
        playCount: 0,
        pauseCount: 0,
        lastVolume: null as number | null,
      };
      (window as unknown as Record<string, unknown>).__audioStats = stats;

      const origPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        stats.playCount += 1;
        stats.lastVolume = this.volume;
        return origPlay.call(this).catch(() => {});
      };
      const origPause = HTMLMediaElement.prototype.pause;
      HTMLMediaElement.prototype.pause = function () {
        stats.pauseCount += 1;
        return origPause.call(this);
      };
    });

    // 1. Login as seeded host
    await page.goto('/login');
    await page.fill('input[type="email"]', 'ananya.kapoor@utsavly.local');
    await page.fill('input[type="password"]', 'HostPassword123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    // 2. Open Invitation Designer -> Background Music tab
    await page.goto('/dashboard/designer');
    await expect(page.getByRole('button', { name: /Background Music/i })).toBeVisible();
    await page.getByRole('button', { name: /Background Music/i }).click();
    await expect(page.getByRole('heading', { name: 'Background Music' })).toBeVisible();

    // 3. Reject YouTube streaming URLs on External URL tab
    await page.getByRole('button', { name: /External Audio URL/i }).click();
    await page.getByRole('checkbox', { name: /Rights & Permission Confirmation/i }).check();
    await page.getByRole('textbox', { name: /Direct HTTPS Audio URL/i }).fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    const validateUrlBtn = page.getByRole('button', { name: /Validate & Apply URL/i });
    await validateUrlBtn.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await validateUrlBtn.click();
    await expect(
      page.getByText(/YouTube, Spotify, Instagram, and streaming page links cannot be used/i),
    ).toBeVisible();

    // 4. Test Custom Audio Upload (1.2s valid WAV)
    await page.getByRole('button', { name: /Upload Custom Audio/i }).click();
    await page.getByRole('checkbox', { name: /Rights & Permission Confirmation/i }).check();
    const fileInput = page.locator('input[type="file"][accept*=".mp3"]');
    await fileInput.setInputFiles({
      name: 'royal-shehnai-test.wav',
      mimeType: 'audio/wav',
      buffer: createTinyWavBuffer(1.2),
    });
    await expect(page.getByText(/Custom audio uploaded safely/i)).toBeVisible({ timeout: 10000 });

    // 5. Switch to Built-in Library track, preview, save, and publish
    await page.getByRole('button', { name: /Built-in Library/i }).evaluate((el) =>
      el.scrollIntoView({ behavior: 'instant', block: 'center' }),
    );
    await page.getByRole('button', { name: /Built-in Library/i }).click();
    await page.getByRole('button', { name: 'Royal Wedding', exact: true }).click();
    await expect(page.getByText('Royal Palace Darbar').first()).toBeVisible();
    await page.getByRole('button', { name: 'Use Track' }).first().evaluate((el) =>
      el.scrollIntoView({ behavior: 'instant', block: 'center' }),
    );
    await page.getByRole('button', { name: 'Use Track' }).first().click();
    await expect(page.getByText(/Selected "Royal Palace Darbar"/i)).toBeVisible();

    await page.getByRole('button', { name: /Preview Track/i }).click();
    await page.waitForTimeout(250);
    await page.getByRole('button', { name: /Pause Preview/i }).click();

    await page.getByRole('button', { name: /Save Draft/i }).evaluate((el) =>
      el.scrollIntoView({ behavior: 'instant', block: 'center' }),
    );
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Invitation draft saved/i)).toBeVisible();
    const publishBtn = page.getByRole('button', { name: /Publish Invitation/i });
    if (await publishBtn.isVisible()) {
      await publishBtn.click();
      await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible();
    }

    // 6. Resolve live event slug & open guest invitation cleanly
    const eventsRes = await page.evaluate(async () => {
      const tok = localStorage.getItem('utsavly_access_token');
      const r = await fetch('/api/v1/events', { headers: { Authorization: `Bearer ${tok}` } });
      return r.json();
    });
    const slug = eventsRes[0].slug;

    await page.goto(`/${slug}`);
    await page.evaluate(() => {
      sessionStorage.clear();
      localStorage.removeItem('utsavly_access_token');
      localStorage.removeItem('utsavly_refresh_token');
    });
    await page.reload({ waitUntil: 'networkidle' });

    // 7. Initially paused on closed envelope
    const preOpenStats = await page.evaluate(
      () => (window as unknown as { __audioStats: { playCount: number } }).__audioStats,
    );
    expect(preOpenStats.playCount).toBe(0);

    const musicControl = page.getByTestId('guest-floating-music-control');
    await expect(musicControl).toBeVisible();
    const toggleBtn = page.getByTestId('guest-music-toggle-btn');
    await expect(toggleBtn).toHaveAttribute('data-playing', 'false');

    // Verify floating control fits inside viewport without overflowing
    const vp = page.viewportSize()!;
    const box = await musicControl.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);

    // 8. Tap envelope -> music starts synchronously
    await page.getByText(/Tap/i).first().click();
    await page.waitForTimeout(1200);

    const postOpenStats = await page.evaluate(
      () => (window as unknown as { __audioStats: { playCount: number } }).__audioStats,
    );
    expect(postOpenStats.playCount).toBe(1);
    await expect(toggleBtn).toHaveAttribute('data-playing', 'true');

    // 9. Scroll & interact with Patrika -> music MUST NOT restart (playCount stays 1)
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(250);
    const patrika = page.getByRole('button', { name: /Patrika|Tap to Open/i }).first();
    if (await patrika.isVisible()) {
      await patrika.click();
    }
    await page.waitForTimeout(250);
    const afterInteractStats = await page.evaluate(
      () => (window as unknown as { __audioStats: { playCount: number } }).__audioStats,
    );
    expect(afterInteractStats.playCount).toBe(1);

    // 10. Pause, resume, mute, and unmute
    await toggleBtn.click();
    await expect(toggleBtn).toHaveAttribute('data-playing', 'false');
    await toggleBtn.click();
    await expect(toggleBtn).toHaveAttribute('data-playing', 'true');

    const muteBtn = page.getByRole('button', { name: /Mute background music/i });
    await muteBtn.click();
    await expect(page.getByRole('button', { name: /Unmute background music/i })).toBeVisible();
    await page.getByRole('button', { name: /Unmute background music/i }).click();
    await expect(page.getByRole('button', { name: /Mute background music/i })).toBeVisible();

    // 11. Navigate to /demo (no background music configured) -> control stays hidden
    await page.goto('/demo', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('guest-floating-music-control')).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});
