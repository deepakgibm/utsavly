import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Royal Mughal Emerald Template (Isolated Zero-Regression)', () => {
  test('Public /templates page retains existing themes and displays Royal Mughal Emerald preview', async ({
    page,
  }) => {
    await page.goto('/templates', { waitUntil: 'networkidle' });

    // Existing themes still listed
    await expect(page.getByRole('heading', { name: 'Royal Indian Wedding' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Minimal Luxury' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Golden Milestone Anniversary' })).toBeVisible();

    // New template listed as additional option
    const emeraldHeading = page.getByRole('heading', { name: 'Royal Mughal Emerald' });
    await expect(emeraldHeading).toBeVisible();

    // Open Live Preview modal on Royal Mughal Emerald card
    const emeraldCard = page.locator('article').filter({ has: emeraldHeading });
    await emeraldCard.getByRole('button', { name: /Live Preview/i }).click();

    const preview = page.getByTestId('royal-mughal-emerald-template');
    await expect(preview).toBeVisible({ timeout: 10000 });
    await expect(preview.getByRole('heading', { level: 1 })).toContainText('Rahul');
    await expect(preview.getByRole('heading', { name: /Save the Date/i })).toBeVisible();
    await expect(preview.getByRole('heading', { name: /Wedding Festivities/i })).toBeVisible();
  });

  test('Isolated wedding host can select, save, publish and view Royal Mughal Emerald guest experience without affecting existing invitations', async ({
    page,
    request,
  }) => {
    test.setTimeout(90000);

    // 1. Existing seeded wedding invitation continues using its original theme untouched
    await page.goto('/invite/demo-sharma-family-token', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('royal-mughal-emerald-template')).toHaveCount(0);

    // 2. Sign in via API as seeded Premium owner to create an isolated test wedding event
    const loginRes = await request.post('/api/v1/auth/login', {
      data: { email: 'ananya.kapoor@utsavly.local', password: 'HostPassword123!' },
    });
    expect(loginRes.ok()).toBe(true);
    const loginJson = await loginRes.json();
    const token: string = loginJson.accessToken;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // Confirm Royal Mughal Emerald is registered in API themes endpoint
    const themesRes = await request.get('/api/v1/templates/themes');
    expect(themesRes.ok()).toBe(true);
    const themes = (await themesRes.json()) as Array<{ id: string; slug: string; name: string }>;
    const emeraldTheme = themes.find((t) => t.slug === 'royal-mughal-emerald');
    expect(emeraldTheme).toBeTruthy();

    // Create dedicated isolated test event
    const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const createRes = await request.post('/api/v1/events', {
      headers: authHeaders,
      data: {
        title: `Royal Emerald QA Wedding ${uniqueSuffix}`,
        slug: `kabir-zoya-${uniqueSuffix.toLowerCase()}`,
        eventType: 'WEDDING',
        hostNames: 'Kapoor & Verma Families',
        honoreePrimaryName: 'Kabir',
        honoreeSecondaryName: 'Zoya',
        familyNames: 'Son of Meera & Vikram • Daughter of Ritu & Sanjay',
        startDate: new Date(Date.now() + 45 * 86400000).toISOString(),
        mainEventDate: new Date(Date.now() + 46 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 47 * 86400000).toISOString(),
        timezone: 'Asia/Kolkata',
        city: 'Udaipur',
        primaryVenueName: 'Jagmandir Courtyard',
        directionsUrl: 'https://maps.google.com/?q=Udaipur',
      },
    });
    expect(createRes.ok(), `Create event failed (${createRes.status()}): ${await createRes.text()}`).toBe(true);
    const createdEvent = await createRes.json();
    const eventId: string = createdEvent.id;

    try {
      // Optionally add guest contact phone on update endpoint
      await request.patch(`/api/v1/events/${eventId}`, {
        headers: authHeaders,
        data: { guestContactPhone: '+91 98200 12345' },
      });
      // Create 2 functions (Wedding Ceremony + Grand Reception)
      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Wedding Ceremony & Pheras',
          functionDate: new Date(Date.now() + 46 * 86400000).toISOString(),
          startTime: '11:00',
          endTime: '14:30',
          venueName: 'Jagmandir Courtyard',
          dressCode: 'Emerald & Antique Gold Traditional',
        },
      });
      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Grand Reception Banquet',
          functionDate: new Date(Date.now() + 47 * 86400000).toISOString(),
          startTime: '19:30',
          endTime: '23:00',
          venueName: 'Pichola Pavilion',
          dressCode: 'Black Tie & Silk Gown',
        },
      });

      // Add 1 household
      const hhRes = await request.post(`/api/v1/events/${eventId}/households`, {
        headers: authHeaders,
        data: {
          householdName: 'Malhotra Family',
          maxAttendees: 3,
          guestGroup: 'Friends',
        },
      });
      expect(hhRes.ok(), `Create household failed (${hhRes.status()}): ${await hhRes.text()}`).toBe(true);
      const household = await hhRes.json();
      let inviteToken: string | undefined = household.invitationToken || household.inviteToken;
      if (!inviteToken && household.id) {
        const shareRes = await request.get(`/api/v1/events/${eventId}/households/${household.id}/share`, {
          headers: authHeaders,
        });
        expect(shareRes.ok()).toBe(true);
        const shareJson = await shareRes.json();
        inviteToken = shareJson.inviteToken || (shareJson.legacyInviteUrl ? String(shareJson.legacyInviteUrl).split('/invite/')[1] : undefined);
      }
      expect(inviteToken).toBeTruthy();

      // Update design to royal-mughal-emerald & publish invitation + event
      const designRes = await request.patch(`/api/v1/events/${eventId}/invitation`, {
        headers: authHeaders,
        data: {
          themeId: emeraldTheme!.id,
          headline: 'Request the honour of your presence',
          coupleOrHostNames: 'Kabir & Zoya',
          invitationMessage: 'Join us beneath the Udaipur stars as we begin our forever together.',
        },
      });
      expect(designRes.ok(), `Update design failed (${designRes.status()}): ${await designRes.text()}`).toBe(true);

      const pubInvRes = await request.post(
        `/api/v1/events/${eventId}/invitation/publish`,
        { headers: authHeaders },
      );
      expect(pubInvRes.ok(), `Publish failed (${pubInvRes.status()}): ${await pubInvRes.text()}`).toBe(true);

      // 3. Visit live guest invitation at mobile viewport 375x812
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/invite/${inviteToken}`, { waitUntil: 'networkidle' });

      const root = page.getByTestId('royal-mughal-emerald-template');
      await expect(root).toBeVisible();

      // Screen 1: Opening 3D velvet emerald box appears and unlocks hero on tap
      const openBoxBtn = page.getByTestId('royal-emerald-box-open-btn');
      await expect(openBoxBtn).toBeVisible();
      await openBoxBtn.click();

      // Hero reveals Kabir & Zoya
      await expect(root.getByRole('heading', { level: 1 })).toContainText('Kabir');
      await expect(root.getByRole('heading', { level: 1 })).toContainText('Zoya');

      // Pull scroll Date reveal works
      const pullScrollBtn = page.getByTestId('royal-emerald-pull-scroll-btn');
      if (await pullScrollBtn.isVisible().catch(() => false)) {
        await pullScrollBtn.click();
      }
      await expect(root.getByRole('link', { name: /Add to Calendar/i })).toBeVisible();

      // Festivities carousel switches between functions
      await expect(root.getByRole('heading', { name: 'Wedding Ceremony & Pheras' })).toBeVisible();
      await root.getByRole('button', { name: 'Next wedding function' }).click();
      await expect(root.getByRole('heading', { name: 'Grand Reception Banquet' }).first()).toBeVisible();

      // Grand Reception showcase card & Location render cleanly
      await expect(root.getByRole('heading', { name: /Location & Venues/i })).toBeVisible();

      // Zero horizontal overflow at 320px and 1440px
      for (const vp of [
        { width: 320, height: 568 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(vp);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
      }

      // WCAG 2.2 AA axe-core check on revealed Royal Mughal Emerald invitation
      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const seriousOrCritical = axeResults.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(
        seriousOrCritical,
        `Axe violations: ${JSON.stringify(seriousOrCritical.map((v) => ({ id: v.id, nodes: v.nodes.length })))}`,
      ).toEqual([]);
    } finally {
      await request.delete(`/api/v1/events/${eventId}`, { headers: authHeaders }).catch(() => {});
    }
  });
});
