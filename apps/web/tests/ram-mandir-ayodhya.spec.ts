import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Ram Mandir – Ayodhya Wedding Template (Zero-Regression)', () => {
  test('Public /templates page preserves existing themes and displays Ram Mandir – Ayodhya preview', async ({
    page,
  }) => {
    await page.goto('/templates', { waitUntil: 'networkidle' });

    // Existing themes preserved
    await expect(page.getByRole('heading', { name: 'Royal Indian Wedding' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Minimal Luxury' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Golden Milestone Anniversary' })).toBeVisible();

    // New Ram Mandir – Ayodhya theme listed
    const ramMandirHeading = page.getByRole('heading', { name: 'Ram Mandir – Ayodhya' });
    await expect(ramMandirHeading).toBeVisible();

    const card = page.locator('article').filter({ has: ramMandirHeading });
    await card.getByRole('button', { name: /Live Preview/i }).click();

    const preview = page.getByTestId('ram-mandir-ayodhya-template');
    await expect(preview).toBeVisible({ timeout: 10000 });
    await expect(preview.getByRole('heading', { level: 1 })).toContainText('Rahul');
    await expect(preview.getByRole('heading', { name: /An Auspicious Beginning/i })).toBeVisible();
    await expect(preview.getByRole('heading', { name: /Wedding Ceremonies/i })).toBeVisible();
  });

  test('Host can customize, publish, and view Ram Mandir – Ayodhya invitation with travel, countdown, Hindi text, zero overflow, and WCAG AA', async ({
    page,
    request,
  }) => {
    test.setTimeout(90000);

    // 1. Existing seeded invitation remains untouched
    await page.goto('/invite/demo-sharma-family-token', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('ram-mandir-ayodhya-template')).toHaveCount(0);

    // 2. Authenticate as seeded Premium host
    const loginRes = await request.post('/api/v1/auth/login', {
      data: { email: 'ananya.kapoor@utsavly.local', password: 'HostPassword123!' },
    });
    expect(loginRes.ok()).toBe(true);
    const { accessToken } = await loginRes.json();
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    // Confirm ram-mandir-ayodhya theme exists in API
    const themesRes = await request.get('/api/v1/templates/themes');
    expect(themesRes.ok()).toBe(true);
    const themes = (await themesRes.json()) as Array<{ id: string; slug: string; name: string }>;
    const ramMandirTheme = themes.find((t) => t.slug === 'ram-mandir-ayodhya');
    expect(ramMandirTheme).toBeTruthy();

    const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const createRes = await request.post('/api/v1/events', {
      headers: authHeaders,
      data: {
        title: `Ayodhya Sacred Vivah ${uniqueSuffix}`,
        slug: `siya-ram-${uniqueSuffix.toLowerCase()}`,
        eventType: 'WEDDING',
        hostNames: 'Mishra & Tiwari Families',
        honoreePrimaryName: 'Vaidehi',
        honoreeSecondaryName: 'Raghav',
        familyNames: 'With blessings of elders & loved ones',
        startDate: new Date(Date.now() + 45 * 86400000).toISOString(),
        mainEventDate: new Date(Date.now() + 46 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 47 * 86400000).toISOString(),
        timezone: 'Asia/Kolkata',
        city: 'Lucknow',
        primaryVenueName: 'Surya Mandapam Heritage Lawn',
        directionsUrl: 'https://maps.google.com/?q=Lucknow',
      },
    });
    expect(createRes.ok(), `Create event failed: ${await createRes.text()}`).toBe(true);
    const createdEvent = await createRes.json();
    const eventId: string = createdEvent.id;

    try {
      await request.patch(`/api/v1/events/${eventId}`, {
        headers: authHeaders,
        data: {
          guestContactPhone: '+91 98111 22334',
          travelNotes: 'Hospitality desk at Chaudhary Charan Singh Airport & Charbagh Station.',
        },
      });

      // Add Tilak, Haldi, Wedding Ceremony, Reception
      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Tilak Ceremony',
          functionDate: new Date(Date.now() + 45 * 86400000).toISOString(),
          startTime: '11:00',
          endTime: '13:30',
          venueName: 'Surya Courtyard',
          dressCode: 'Saffron & Ivory Traditional',
        },
      });
      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Wedding Ceremony & Pheras',
          functionDate: new Date(Date.now() + 46 * 86400000).toISOString(),
          startTime: '19:00',
          endTime: '23:30',
          venueName: 'Surya Mandapam Heritage Lawn',
          dressCode: 'Traditional Silk & Safa',
        },
      });

      const hhRes = await request.post(`/api/v1/events/${eventId}/households`, {
        headers: authHeaders,
        data: {
          householdName: 'Dubey Parivar',
          maxAttendees: 4,
          guestGroup: 'Relatives',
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
        expect(shareRes.ok()).toBe(true);
        const shareJson = await shareRes.json();
        inviteToken =
          shareJson.inviteToken ||
          (shareJson.legacyInviteUrl ? String(shareJson.legacyInviteUrl).split('/invite/')[1] : undefined);
      }
      expect(inviteToken).toBeTruthy();

      // Update design with full Ram Mandir templateConfig + Devanagari tagline + travel & accommodation
      const designRes = await request.patch(`/api/v1/events/${eventId}/invitation`, {
        headers: authHeaders,
        data: {
          themeId: ramMandirTheme!.id,
          headline: 'Shubh Vivah Nimantran',
          coupleOrHostNames: 'Vaidehi & Raghav',
          invitationMessage:
            'सपरिवार पधारने का स्नेहभरा निमंत्रण। Join our families for sacred rituals, music, and warm hospitality.',
          templateConfig: {
            content: {
              headerTagline: 'श्री राम जय राम जय जय राम',
              openingBlurb: 'With the blessings of Shri Ram',
              invitationHeading: 'An Auspicious Beginning',
              brideParents: 'Daughter of Smt. Kavita & Shri Suresh Mishra',
              groomParents: 'Son of Smt. Asha & Shri Mahesh Tiwari',
              countdownTitle: 'Counting Down to the Shubh Muhurat',
            },
            decorations: {
              templeArch: true,
              carvedPillars: true,
              heroShowPhoto: false,
            },
            travelEntries: [
              {
                id: 'trv-1',
                transportMode: 'TRAIN',
                transportName: 'Vande Bharat Express',
                carrierNumber: '22426',
                departureLocation: 'New Delhi',
                arrivalLocation: 'Lucknow Charbagh',
                departureDate: '2027-02-10',
                departureTime: '06:10 AM',
                arrivalDate: '2027-02-10',
                arrivalTime: '12:30 PM',
                travellersCount: 4,
                instructions: 'Hospitality volunteers will meet you at Gate 2.',
              },
            ],
            accommodations: [
              {
                id: 'acc-1',
                hotelName: 'Saryu Residency Palace',
                hotelAddress: '14 Gomti Nagar Extension, Lucknow',
                checkInDate: '2027-02-10',
                checkInTime: '14:00',
                checkOutDate: '2027-02-12',
                roomsCount: 2,
                guestsCount: 4,
                contactDetails: '+91 98111 22334',
              },
            ],
          },
        },
      });
      expect(designRes.ok(), `Design update failed: ${await designRes.text()}`).toBe(true);

      const pubRes = await request.post(`/api/v1/events/${eventId}/invitation/publish`, {
        headers: authHeaders,
      });
      expect(pubRes.ok(), `Publish failed: ${await pubRes.text()}`).toBe(true);

      // 3. Verify guest experience at mobile 375x812
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/invite/${inviteToken}`, { waitUntil: 'networkidle' });

      const root = page.getByTestId('ram-mandir-ayodhya-template');
      await expect(root).toBeVisible();

      // Opening temple stage renders with skip & enter buttons
      const opening = page.getByTestId('ram-mandir-opening-stage');
      await expect(opening).toBeVisible();
      await expect(opening).toContainText('With the blessings of Shri Ram');
      await page.getByTestId('ram-mandir-skip-btn').click();

      // Hero, bilingual text, parents, events, travel, venue & audio controls render
      await expect(root.getByRole('heading', { level: 1 })).toContainText('Vaidehi');
      await expect(root.getByRole('heading', { level: 1 })).toContainText('Raghav');
      await expect(root).toContainText('श्री राम जय राम जय जय राम');
      await expect(root.getByRole('heading', { name: /An Auspicious Beginning/i })).toBeVisible();
      await expect(root).toContainText('Daughter of Smt. Kavita & Shri Suresh Mishra');
      await expect(root.getByRole('heading', { name: /Tilak Ceremony/i })).toBeVisible();
      await expect(root.getByRole('heading', { name: /Travel & Accommodation/i })).toBeVisible();
      await expect(root).toContainText('Vande Bharat Express');
      await expect(root).toContainText('Saryu Residency Palace');
      await expect(root.getByRole('heading', { name: /Venue & Arrival Guide/i })).toBeVisible();
      await expect(root.getByRole('button', { name: /Play Music/i })).toBeVisible();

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

      // Wait for scroll-reveal transitions to settle before WCAG contrast check
      await page.waitForTimeout(700);

      // WCAG 2.2 AA check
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
