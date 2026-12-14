import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import * as zlib from 'zlib';

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

/**
 * Generates a valid uncompressed/deflated RGB PNG buffer in memory
 * with two warm portrait-skin face blocks in the upper half so local
 * face-focus detection & dimension inspection can be exercised realistically.
 */
function createPortraitPngBuffer(width: number, height: number): Buffer {
  const rowBytes = width * 3 + 1;
  const raw = Buffer.alloc(rowBytes * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * rowBytes;
    raw[rowStart] = 0; // Filter type 0
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 3;
      const inLeftFace =
        x > width * 0.28 && x < width * 0.44 && y > height * 0.14 && y < height * 0.34;
      const inRightFace =
        x > width * 0.54 && x < width * 0.70 && y > height * 0.16 && y < height * 0.36;

      if (inLeftFace || inRightFace) {
        // Warm natural skin tone
        raw[idx] = 206;
        raw[idx + 1] = 152;
        raw[idx + 2] = 118;
      } else {
        // Festive burgundy/ivory attire & backdrop
        raw[idx] = y > height * 0.45 ? 92 : 244;
        raw[idx + 1] = y > height * 0.45 ? 17 : 235;
        raw[idx + 2] = y > height * 0.45 ? 36 : 224;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const REQUIRED_WIDTHS = [320, 375, 430, 768, 1366, 1440];

test.describe('Invitation Designer Photo Editor & Multi-Viewport Consistency', () => {
  test('Upload couple portrait, warn on low-res, adjust/zoom/rotate/reset/save crop, preserve across theme switches & published guest link', async ({
    page,
  }, testInfo) => {
    test.setTimeout(120000);
    const unique = `${Date.now()}-${testInfo.parallelIndex}-${Math.floor(Math.random() * 1000)}`;
    const hostEmail = `photo.host.${unique}@utsavly.local`;

    // 1. Register isolated test host and create celebration
    await page.goto('/register');
    await page.getByLabel(/Full name/i).fill('Kavya & Rohan');
    await page.getByLabel(/Email address/i).fill(hostEmail);
    await page.getByLabel(/^Password/i).fill('PhotoTestPass123!');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });

    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByLabel(/Event title/i).fill(`Kavya & Rohan Wedding ${unique}`);
    await page.getByLabel(/Host names/i).fill('Kapoor & Malhotra Families');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Save Event Draft/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/designer/, { timeout: 15000 });
    await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).not.toHaveValue('', {
      timeout: 15000,
    });

    const fileInput = page.locator('input[type="file"][accept*="image/jpeg"]');

    // 2. Upload low-resolution photo -> verifies warning appears cleanly
    const lowResPng = createPortraitPngBuffer(320, 240);
    await fileInput.setInputFiles({
      name: 'small-preview.png',
      mimeType: 'image/png',
      buffer: lowResPng,
    });
    await expect(page.getByText(/Low-resolution photo/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Cover photo uploaded/i)).toBeVisible({ timeout: 15000 });

    // 3. Upload crisp portrait couple photo (800x1000) -> clears warning, detects faces locally
    const couplePng = createPortraitPngBuffer(800, 1000);
    await fileInput.setInputFiles({
      name: 'couple-portrait.png',
      mimeType: 'image/png',
      buffer: couplePng,
    });
    await expect(page.getByText(/800×1000px/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Low-resolution photo/i)).toHaveCount(0);
    await expect(page.getByText(/Cover photo uploaded/i)).toBeVisible({ timeout: 15000 });

    const previewRegion = page.getByRole('region', { name: /Invitation live preview/i });
    const uploadedSrc = await previewRegion
      .getByTestId('invitation-cover-image')
      .getAttribute('src');
    expect(uploadedSrc).toBeTruthy();
    expect(uploadedSrc!.startsWith('/uploads/')).toBe(true);
    expect(uploadedSrc!.startsWith('blob:')).toBe(false);

    // 4. Open Adjust Photo modal, test Reset / Rotate / Fit / Fill / Drag / Zoom / Save
    await page.getByRole('button', { name: /Adjust Photo/i }).click();
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();

    // Run axe-core WCAG check on the open modal
    const modalAxe = await new AxeBuilder({ page })
      .include('dialog[open]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      modalAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious'),
    ).toEqual([]);

    // Drag crop stage horizontally & vertically
    const stage = dialog.getByTestId('photo-crop-stage');
    const stageBox = await stage.boundingBox();
    expect(stageBox).toBeTruthy();
    await page.mouse.move(stageBox!.x + stageBox!.width / 2, stageBox!.y + stageBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      stageBox!.x + stageBox!.width / 2 - 40,
      stageBox!.y + stageBox!.height / 2 + 25,
      { steps: 5 },
    );
    await page.mouse.up();

    // Test Rotate 90°, Fit Image, Fill Frame, and Reset
    await dialog.getByRole('button', { name: /Rotate 90°/i }).click();
    await dialog.getByRole('button', { name: /Fit Image/i }).click();
    await dialog.getByRole('button', { name: /Fill Frame/i }).click();
    await dialog.getByRole('button', { name: /^Reset$/i }).click();

    // Fine-tune exact focal point, zoom, layout preset, and toggle modal preview desktop/mobile
    await dialog.locator('#crop-zoom-slider').fill('1.35');
    await dialog.locator('#crop-x-slider').fill('54');
    await dialog.locator('#crop-y-slider').fill('22');
    await dialog.getByRole('button', { name: /Portrait Hero/i }).click();

    await dialog.getByRole('button', { name: /Mobile/i }).click();
    await expect(dialog.getByTestId('crop-modal-live-preview')).toHaveCSS('width', '340px');
    await dialog.getByRole('button', { name: /Desktop/i }).click();

    await dialog.getByRole('button', { name: /Save Crop/i }).click();
    await expect(dialog).toBeHidden({ timeout: 10000 });
    await expect(page.getByText(/Photo crop & positioning saved/i)).toBeVisible({ timeout: 10000 });

    // 5. Reload Designer page and verify crop & original image persisted cleanly in DB
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Invitation', exact: true }).click();
    const restoredImg = previewRegion.getByTestId('invitation-cover-image');
    await expect(restoredImg).toHaveAttribute('src', uploadedSrc!);
    await expect(restoredImg).toHaveAttribute('data-focal-x', '54');
    await expect(restoredImg).toHaveAttribute('data-focal-y', '22');
    await expect(restoredImg).toHaveAttribute('data-zoom', '1.35');
    await expect(restoredImg).toHaveAttribute('data-layout', 'portrait-hero');

    // Verify switching active templates preserves photo + crop settings
    const themeSelect = page.locator('#designer-theme');
    await expect(themeSelect).toBeVisible();
    const emeraldOptionValue = await themeSelect
      .locator('option', { hasText: /Emerald/i })
      .getAttribute('value');
    const ramMandirOptionValue = await themeSelect
      .locator('option', { hasText: /Ram Mandir/i })
      .getAttribute('value');
    if (emeraldOptionValue && ramMandirOptionValue) {
      await themeSelect.selectOption(emeraldOptionValue);
      await expect(restoredImg).toHaveAttribute('src', uploadedSrc!);
      await expect(restoredImg).toHaveAttribute('data-focal-y', '22');
      await expect(restoredImg).toHaveAttribute('data-zoom', '1.35');
      await themeSelect.selectOption(ramMandirOptionValue);
    }

    // Switch layout inline to Background Photo, then back to Portrait Hero before publishing
    await page.getByRole('button', { name: /Background Photo/i }).click();
    await expect(restoredImg).toHaveAttribute('data-layout', 'background');
    await page.getByRole('button', { name: /Portrait Hero/i }).click();
    await expect(restoredImg).toHaveAttribute('data-layout', 'portrait-hero');

    // Check Designer desktop vs mobile preview toggles
    await page.getByRole('button', { name: /^Mobile$/i }).click();
    await expect(restoredImg).toHaveAttribute('data-focal-y', '22');
    await page.getByRole('button', { name: /^Desktop$/i }).click();

    // 7. Publish invitation, create a guest household, and inspect published guest invitation
    await page.getByRole('button', { name: /Publish Invitation/i }).click();
    await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

    await page.goto('/dashboard/guests');
    await page.getByRole('button', { name: /Add Household/i }).click();
    await page.getByLabel(/Household name/i).fill('Verma Photo Check');
    await page.getByLabel(/Maximum attendees/i).fill('2');
    await page.getByRole('dialog').getByRole('button', { name: /Add Household/i }).click();
    await expect(page.getByText('Verma Photo Check')).toBeVisible({ timeout: 10000 });

    await page.goto('/dashboard/sharing');
    const inviteInput = page.getByLabel(/Personal invitation link/i);
    await expect(inviteInput).toBeVisible({ timeout: 10000 });
    const inviteUrl = await inviteInput.inputValue();

    // 8. Visit actual published guest invitation across all required screen widths
    await page.goto(new URL(inviteUrl).pathname, { waitUntil: 'networkidle' });
    const guestSkip = page.getByRole('button', { name: /Skip intro/i });
    if (await guestSkip.isVisible().catch(() => false)) {
      await guestSkip.click();
    }
    const guestImg = page.getByTestId('invitation-cover-image');
    await expect(guestImg).toBeVisible({ timeout: 10000 });
    await expect(guestImg).toHaveAttribute('src', uploadedSrc!);
    await expect(guestImg).toHaveAttribute('data-focal-x', '54');
    await expect(guestImg).toHaveAttribute('data-focal-y', '22');
    await expect(guestImg).toHaveAttribute('data-zoom', '1.35');
    await expect(guestImg).toHaveAttribute('data-layout', 'portrait-hero');

    for (const width of REQUIRED_WIDTHS) {
      await page.setViewportSize({ width, height: 840 });
      const metrics = await page.evaluate(() => {
        const img = document.querySelector('[data-testid="invitation-cover-image"]') as HTMLImageElement | null;
        const rect = img?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          complete: Boolean(img?.complete),
          naturalWidth: img?.naturalWidth || 0,
          renderedWidth: rect?.width || 0,
          renderedHeight: rect?.height || 0,
        };
      });
      expect(metrics.overflow, `Horizontal overflow on guest invite at ${width}px`).toBe(false);
      expect(metrics.complete, `Image did not load at ${width}px`).toBe(true);
      expect(metrics.naturalWidth, `Broken naturalWidth at ${width}px`).toBeGreaterThan(0);
      expect(metrics.renderedHeight, `Zero rendered image height at ${width}px`).toBeGreaterThan(100);
    }
  });
});
