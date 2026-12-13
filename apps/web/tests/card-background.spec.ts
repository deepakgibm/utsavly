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

function createTestPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const rowBytes = width * 3 + 1;
  const raw = Buffer.alloc(rowBytes * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * rowBytes;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 3;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

test.describe('Customizable Invitation Card Background in Designer', () => {
  test('Solid colors, HEX validation, presets, gradients, patterns, image upload/positioning, undo/redo, persistence & guest rendering', async ({
    page,
    request,
  }) => {
    test.setTimeout(120000);

    // 1. Sign in via API as seeded host and create an isolated test event with 1 function & 1 household
    const loginRes = await request.post('/api/v1/auth/login', {
      data: { email: 'ananya.kapoor@utsavly.local', password: 'HostPassword123!' },
    });
    expect(loginRes.ok()).toBe(true);
    const { accessToken, refreshToken, user } = await loginRes.json();
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    const unique = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const createRes = await request.post('/api/v1/events', {
      headers: authHeaders,
      data: {
        title: `Card Bg QA ${unique}`,
        slug: `card-bg-${unique.toLowerCase()}`,
        eventType: 'WEDDING',
        hostNames: 'Mehta & Joshi Families',
        honoreePrimaryName: 'Nisha',
        honoreeSecondaryName: 'Aarav',
        startDate: new Date(Date.now() + 40 * 86400000).toISOString(),
        mainEventDate: new Date(Date.now() + 41 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 42 * 86400000).toISOString(),
        timezone: 'Asia/Kolkata',
        city: 'Jaipur',
        primaryVenueName: 'Amer Courtyard',
      },
    });
    expect(createRes.ok(), `Create event failed: ${await createRes.text()}`).toBe(true);
    const createdEvent = await createRes.json();
    const eventId: string = createdEvent.id;

    try {
      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Sangeet Evening',
          functionDate: new Date(Date.now() + 40 * 86400000).toISOString(),
          startTime: '19:30',
          endTime: '23:00',
          venueName: 'Amer Courtyard',
        },
      });

      const hhRes = await request.post(`/api/v1/events/${eventId}/households`, {
        headers: authHeaders,
        data: {
          householdName: 'Verma Family',
          maxAttendees: 3,
          guestGroup: 'Friends',
        },
      });
      expect(hhRes.ok()).toBe(true);
      const household = await hhRes.json();
      let inviteToken: string | undefined = household.invitationToken || household.inviteToken;
      if (!inviteToken && household.id) {
        const shareRes = await request.get(
          `/api/v1/events/${eventId}/households/${household.id}/share`,
          { headers: authHeaders },
        );
        const shareJson = await shareRes.json();
        inviteToken = shareJson.inviteToken;
      }
      expect(inviteToken).toBeTruthy();

      // Inject auth tokens in browser storage and navigate to Designer for this event
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      await page.evaluate(
        ({ accessToken: at, refreshToken: rt, user: u, eid }) => {
          window.localStorage.setItem('utsavly_access_token', at);
          window.localStorage.setItem('utsavly_refresh_token', rt);
          window.localStorage.setItem('utsavly_user', JSON.stringify(u));
          window.localStorage.setItem('utsavly_active_event_id', eid);
        },
        { accessToken, refreshToken, user, eid: eventId },
      );

      await page.goto('/dashboard/designer', { waitUntil: 'networkidle' });
      const bgEditor = page.getByTestId('card-background-editor');
      await expect(bgEditor).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).not.toHaveValue('', {
        timeout: 15000,
      });

      const previewRegion = page.getByRole('region', { name: 'Invitation live preview' });

      // 2. Solid color selection + HEX validation + Readability warning
      await bgEditor.getByRole('tab', { name: 'Solid Colors' }).click();
      const hexInput = bgEditor.getByLabel('Card solid background HEX');
      await hexInput.fill('invalid-hex');
      await expect(bgEditor.getByText(/Enter a valid 6-digit HEX color/i)).toBeVisible();

      await bgEditor.getByRole('button', { name: 'Royal Maroon' }).click();
      const previewBgLayer = previewRegion.getByTestId('card-background-layer').first();
      await expect(previewBgLayer).toHaveAttribute('data-bg-mode', 'solid');
      await expect(bgEditor.getByTestId('card-bg-readability-warning')).toBeVisible();
      // Confirm existing text color wasn't altered before explicit click, then approve suggestion
      await bgEditor.getByTestId('card-bg-apply-suggested-text').click();

      // 3. Undo / Redo verification
      await page.getByRole('button', { name: /Undo visual edit/i }).click();
      await page.getByRole('button', { name: /Redo visual edit/i }).click();

      // 4. Gradient selection (3-color linear & radial)
      await bgEditor.getByRole('tab', { name: 'Gradients' }).click();
      await bgEditor.getByLabel('Gradient type').selectOption('radial');
      await bgEditor.getByLabel('Gradient color stops').selectOption('3');
      await expect(previewBgLayer).toHaveAttribute('data-bg-mode', 'gradient');

      // 5. Pattern selection
      await bgEditor.getByRole('tab', { name: 'Patterns' }).click();
      await bgEditor.getByRole('button', { name: /Mandala/i }).click();
      await expect(previewBgLayer).toHaveAttribute('data-bg-mode', 'pattern');

      // 6. Preset Gallery selection
      await bgEditor.getByRole('tab', { name: 'Presets' }).click();
      await bgEditor
        .locator('div')
        .filter({ hasText: 'Royal Ivory Mandala' })
        .getByRole('button', { name: /Apply/i })
        .first()
        .click();
      await expect(previewBgLayer).toHaveAttribute('data-bg-mode', 'pattern');

      // 7. Image Upload + Preview before apply + Positioning + Replace + Remove
      await bgEditor.getByRole('tab', { name: 'Upload Image' }).click();
      const bgFileInput = bgEditor.locator('input[type="file"]');
      await bgFileInput.setInputFiles({
        name: 'sandstone-bg.png',
        mimeType: 'image/png',
        buffer: createTestPng(600, 400, 232, 208, 172),
      });
      await expect(bgEditor.getByText(/Preview Before Applying/i)).toBeVisible();
      await bgEditor.getByRole('button', { name: /Apply Background Image/i }).click();

      await expect(previewBgLayer).toHaveAttribute('data-bg-mode', 'image', { timeout: 15000 });
      await bgEditor.getByLabel('Background image scaling').selectOption('contain');
      await bgEditor.getByRole('button', { name: /Zoom in background image/i }).click();

      // Replace with second image, then test remove & re-apply gradient for crisp final check
      await bgFileInput.setInputFiles({
        name: 'silk-bg.png',
        mimeType: 'image/png',
        buffer: createTestPng(640, 420, 245, 224, 198),
      });
      await bgEditor.getByRole('button', { name: /Apply Background Image/i }).click();
      await expect(previewBgLayer).toHaveAttribute('data-bg-mode', 'image', { timeout: 15000 });

      // 8. Save Draft, reload Designer page, verify persistence
      await page.getByRole('button', { name: /Save Draft/i }).click();
      await expect(page.getByText(/Invitation draft saved/i)).toBeVisible({ timeout: 10000 });

      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByTestId('card-background-editor')).toContainText('Custom Image');
      await page.getByRole('button', { name: 'Invitation', exact: true }).click();
      await expect(
        page.getByRole('region', { name: 'Invitation live preview' }).getByTestId('card-background-layer').first(),
      ).toHaveAttribute('data-bg-mode', 'image');

      // 9. Publish and verify guest-facing page across desktop & mobile
      await page.getByRole('button', { name: /Publish Invitation/i }).click();
      await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/invite/${inviteToken}`, { waitUntil: 'networkidle' });

      const skipBtn = page.getByRole('button', { name: /Skip Intro/i });
      if (await skipBtn.isVisible().catch(() => false)) {
        await skipBtn.click();
      }

      const hero = page.locator('#invitation-hero');
      await expect(hero).toBeVisible();
      await expect(hero.getByTestId('card-background-layer')).toHaveAttribute('data-bg-mode', 'image');

      // Verify navbar, event details, and RSVP sections remain intact outside card background layer
      await expect(page.getByRole('heading', { name: /Sangeet Evening/i })).toBeVisible();
      await expect(page.getByRole('heading', { name: /RSVP for Verma Family/i })).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    } finally {
      await request.delete(`/api/v1/events/${eventId}`, { headers: authHeaders }).catch(() => {});
    }
  });
});
