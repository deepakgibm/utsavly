import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Marriage Event Wizard & Hindu Wedding Card / Envelope Designer', () => {
  test('Marriage wizard omits removed fields while Birthday retains them, separate Envelope & Card studios persist across templates, and Guest Envelope -> Card works on mobile', async ({
    page,
    request,
  }) => {
    test.setTimeout(150000);

    const loginRes = await request.post('/api/v1/auth/login', {
      data: { email: 'ananya.kapoor@utsavly.local', password: 'HostPassword123!' },
    });
    expect(loginRes.ok(), `Seed user login failed: ${await loginRes.text()}`).toBe(true);
    const { accessToken, refreshToken, user } = await loginRes.json();
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.evaluate(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    const uniq = `${Date.now().toString(36)}`;
    let createdEventId: string | null = null;

    try {
      // 1. Inspect Marriage Event Wizard Step 1 & Step 2
      await page.goto('/dashboard/events/new', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Next Step/i }).click();

      // Marriage Wizard must NOT show removed fields
      for (const removedLabel of [
        'Start date',
        'End date',
        'Timezone (IANA)',
        'Cover image URL (optional)',
        'Family names / blessings line',
        'Event description',
      ]) {
        await expect(page.getByLabel(removedLabel, { exact: false })).toHaveCount(0);
      }

      // Marriage Wizard MUST show required & retained fields
      await expect(page.getByLabel('Main Wedding Date', { exact: false })).toBeVisible();
      await expect(page.getByLabel('Venue Address', { exact: false })).toBeVisible();
      await expect(page.getByLabel('Google Maps URL', { exact: false })).toBeVisible();

      // Verify Birthday event type retains Start Date / End Date / Timezone / Cover image / Family / Description
      await page.getByRole('button', { name: /Previous/i }).click();
      await page.getByRole('button', { name: /Birthday/i }).click();
      await page.getByRole('button', { name: /Next Step/i }).click();
      await expect(page.getByLabel('Start date', { exact: false })).toBeVisible();
      await expect(page.getByLabel('End date', { exact: false })).toBeVisible();
      await expect(page.getByLabel('Timezone (IANA)', { exact: false })).toBeVisible();
      await expect(page.getByLabel('Family names / blessings line', { exact: false })).toBeVisible();
      await expect(page.getByLabel('Event description', { exact: false })).toBeVisible();

      // Switch back to Wedding and complete Marriage Wizard
      await page.getByRole('button', { name: /Previous/i }).click();
      await page.getByRole('button', { name: /Wedding/i }).click();
      await page.getByRole('button', { name: /Next Step/i }).click();

      const customSlug = `vikramnandini-${uniq}`.toLowerCase();
      await page.getByLabel('Wedding Title').fill(`Vikram & Nandini Vivah ${uniq}`);
      await page.getByLabel('Groom Name (First Name)').fill('Vikram');
      await page.getByLabel('Bride Name (First Name)').fill('Nandini');
      await page.getByLabel('Personalized Invitation Link Name', { exact: false }).fill(customSlug);
      await page.getByLabel('Main Wedding Date').fill('2027-02-18');
      await page.getByLabel('Main Wedding / Pheras Time', { exact: false }).fill('7:30 PM (Godhuli Vela)');
      await page.getByLabel('Venue Name').fill('Rambagh Palace Lawns');
      await page.getByLabel('City').fill('Jaipur');
      await page.getByLabel('Venue Address').fill('Bhawani Singh Road, Jaipur 302005');
      await page.getByLabel('Google Maps URL', { exact: false }).fill('https://maps.google.com/?q=Rambagh+Palace+Jaipur');

      // Advance through Steps 3..6 and Save
      await page.getByRole('button', { name: /Next Step/i }).click();
      await expect(page.getByText('Functions & Ceremonies')).toBeVisible();
      await page.getByRole('button', { name: /Next Step/i }).click();
      await expect(page.getByText('Traditional Red & Gold')).toBeVisible();
      await page.getByRole('button', { name: /Next Step/i }).click();
      await page.getByRole('button', { name: /Next Step/i }).click();
      await expect(page.getByText(/18|2027-02-18/)).toBeVisible();

      await page.getByRole('button', { name: /Save Event Draft/i }).click();
      await page.waitForURL('**/dashboard/designer', { timeout: 20000 });

      createdEventId = await page.evaluate(() =>
        window.localStorage.getItem('utsavly_active_event_id'),
      );
      expect(createdEventId).toBeTruthy();

      // 2. Test Upgraded Multi-Theme Luxury Envelope Designer & 6 Visual Prototypes
      await page.getByRole('button', { name: /Envelope Designer/i }).click();
      await expect(page.getByText('Presentation Studio Customisation')).toBeVisible();

      // Open 6 Visual Prototypes Showcase and verify all 6 render cleanly (with Ivory default, NOT Emerald)
      await page.getByRole('button', { name: /6 Visual Prototypes/i }).click();
      await expect(page.getByText('1. Royal Red & Antique Gold Box')).toBeVisible();
      await expect(page.getByText('2. Ivory & Champagne Wax-Sealed Envelope')).toBeVisible();
      await expect(page.getByText('3. Pastel Floral Invitation Box')).toBeVisible();
      await expect(page.getByText('4. Royal Blue & Gold Invitation Book')).toBeVisible();
      await expect(page.getByText('5. Modern Black & Gold Envelope')).toBeVisible();
      await expect(page.getByText('6. Emerald Lacquer Invitation Box')).toBeVisible();

      // Apply Prototype 1 (Royal Red & Antique Gold Box) -> enters studio automatically
      await page.getByRole('button', { name: /Use This Design/i }).first().click();
      await expect(page.getByText('Presentation Studio Customisation')).toBeVisible();

      // Check Material compatibility filtering: Box shows Wooden Finish; Envelope hides Wooden Finish
      await page.getByRole('button', { name: /4\. Material & Finish/i }).click();
      await expect(page.getByRole('button', { name: /Carved Wooden Finish/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /Premium Textured Paper/i })).toHaveCount(0);

      await page.getByRole('button', { name: /2\. Invitation Object/i }).click();
      await page.getByRole('button', { name: /^Envelope$/i }).click();
      await page.getByRole('button', { name: /4\. Material & Finish/i }).click();
      await expect(page.getByRole('button', { name: /Carved Wooden Finish/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Premium Textured Paper/i })).toBeVisible();

      // Switch back to Invitation Box (Royal Decorative Box, Plush Velvet)
      await page.getByRole('button', { name: /2\. Invitation Object/i }).click();
      await page.getByRole('button', { name: /Invitation Box/i }).click();
      await page.getByRole('button', { name: /4\. Material & Finish/i }).click();
      await page.getByRole('button', { name: /Plush Velvet/i }).click();

      // Customize Personalisation & verify Front/Back views
      await page.getByRole('button', { name: /5\. Personalisation/i }).click();
      await page.getByLabel('Show Optional Family Name').check();
      await page.getByLabel('Family name line').fill('With Blessings of Rathore Family');
      await page.getByRole('button', { name: /^Back$/i }).click();
      await expect(page.getByText('Presented With Warmth')).toBeVisible();
      await page.getByRole('button', { name: /^Front$/i }).click();

      // 2b. Test First-Page Cinematic Royal Wedding Hero Studio
      await page.getByRole('button', { name: /Royal Hero Page/i }).click();
      await expect(page.getByText('First-Page Cinematic Royal Wedding Hero')).toBeVisible();
      await page.getByLabel('Romantic introductory line').fill('With blessings of elders,\ntheir forever begins...');
      await page.getByRole('button', { name: /Ivory & Champagne/i }).first().click();

      // 3. Test 3-Panel Hindu Wedding Card Designer & Template Content Preservation
      await page.getByRole('button', { name: /Hindu Wedding Card Designer/i }).click();
      await expect(page.getByRole('heading', { name: '1. God / Divine Blessings' })).toBeVisible();

      // Edit Block 2: Groom Family Lineage
      await page.getByText('2. Groom Family Lineage', { exact: true }).first().click();
      await page.getByLabel("Grandfather's Full Name", { exact: true }).fill('Shri Mahendra Singh Rathore');
      await page.getByLabel("Father's Full Name", { exact: true }).fill('Shri Devendra Singh Rathore');
      await page.getByLabel("Mother's Full Name", { exact: true }).fill('Smt. Gayatri Devi');
      await expect(page.getByText(/Shri Mahendra Singh Rathore/).first()).toBeVisible();

      // Switch templates (Traditional Red & Gold -> Royal Rajasthani -> South Indian Traditional) and verify content preservation
      await page.getByRole('button', { name: /^Themes$/i }).click();
      await page.getByRole('button', { name: /Royal Rajasthani/i }).click();
      await page.getByRole('button', { name: /South Indian Traditional/i }).click();
      await expect(page.getByText(/Shri Mahendra Singh Rathore/).first()).toBeVisible();

      // Test Undo restores previous template cleanly
      await page.getByRole('button', { name: 'Undo visual edit' }).click();
      await expect(page.getByText(/Shri Mahendra Singh Rathore/).first()).toBeVisible();

      // Add custom block & test new Section Designers (Grand Reception theme + persistence)
      await page.getByRole('button', { name: /^Blocks$/i }).click();
      await page.getByRole('button', { name: /\+ Text|Text/i }).first().click();
      await expect(page.getByText('Custom Text Block').first()).toBeVisible();

      await page.getByRole('button', { name: /^Sections$/i }).click();
      await page.getByRole('button', { name: /Festivities 3D Carousel/i }).click();
      await expect(page.getByText('Card Visibility & Display Order')).toBeVisible();
      const firstIconSelect = page.getByLabel('Icon:').first();
      await expect(firstIconSelect).toHaveValue('');
      await expect(firstIconSelect.locator('option[value="engagement"]')).toHaveText('Engagement');
      await expect(firstIconSelect.locator('option[value="reception"]')).toHaveText('Reception');

      await page.getByRole('button', { name: /Grand Reception Card/i }).click();
      await expect(page.getByTestId('grand-reception-card')).toBeVisible();
      await page.getByRole('button', { name: /Emerald Green & Antique Gold/i }).click();
      await expect(page.getByTestId('grand-reception-card')).toHaveAttribute(
        'data-reception-theme',
        'emerald-gold',
      );
      await page.getByRole('button', { name: /RSVP & Celebration Plan/i }).click();
      await expect(page.getByTestId('rsvp-invitation-card')).toBeVisible();
      await expect(page.getByTestId('celebration-plan-card')).toBeVisible();
      await page.getByRole('button', { name: /Patrika & Blocks/i }).click();

      // Save Draft & Publish Invitation
      await page.getByRole('button', { name: /Save Draft/i }).first().click();
      await expect(page.getByText(/Invitation draft saved/i)).toBeVisible({ timeout: 10000 });
      await page.getByRole('button', { name: /Publish Invitation/i }).first().click();
      await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

      // 4. Create Household & Verify Guest Envelope -> Card Flow on Mobile (375px)
      const hhRes = await request.post(`/api/v1/events/${createdEventId}/households`, {
        headers: authHeaders,
        data: { householdName: 'Mehta Family', guestGroup: 'Family' },
      });
      expect(hhRes.ok()).toBe(true);
      const hh = await hhRes.json();
      const shareRes = await request.get(
        `/api/v1/events/${createdEventId}/households/${hh.id}/share`,
        { headers: authHeaders },
      );
      const { inviteToken } = await shareRes.json();
      expect(inviteToken).toBeTruthy();

      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/invite/${inviteToken}`, { waitUntil: 'networkidle' });

      // Envelope appears FIRST & card blocks remain locked behind envelope
      await expect(page.getByTestId('hindu-wedding-guest-view')).toBeVisible();
      await expect(page.getByText('With Blessings of Rathore Family')).toBeVisible();
      await expect(page.getByText('Shri Mahendra Singh Rathore')).toHaveCount(0);

      // Tap envelope to open -> 10s choreographed Cinematic Royal Hero plays Scenes 1 -> 5, then Card & Directions appear
      await page.getByRole('button', { name: /Tap to Open Your Wedding Invitation/i }).click();
      await expect(page.locator('#cinematic-royal-hero')).toBeVisible({ timeout: 6000 });
      await expect(page.locator('#cinematic-royal-hero')).toHaveAttribute('data-cinema-stage', /reveal|environment|couple/);
      await expect(page.getByText(/their forever begins/i)).toBeVisible({ timeout: 10000 });
      await expect(page.locator('#cinematic-royal-hero')).toHaveAttribute('data-cinema-stage', 'settled', { timeout: 10000 });
      await page.getByRole('button', { name: /tap for celebratory sparkle/i }).click();
      await expect(page.locator('#countdown-section')).toBeVisible();
      const [heroBox, countdownBox, cardsBox] = await Promise.all([
        page.locator('#cinematic-royal-hero').boundingBox(),
        page.locator('#countdown-section').boundingBox(),
        page.locator('#hindu-wedding-cards-section').boundingBox(),
      ]);
      expect(heroBox && countdownBox && cardsBox).toBeTruthy();
      expect(countdownBox!.y).toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 2);
      expect(cardsBox!.y).toBeGreaterThanOrEqual(countdownBox!.y + countdownBox!.height - 2);
      await expect(page.locator('[data-testid="invitation-continuous-backdrop"] > div')).toBeVisible();
      await expect(page.locator('#cinematic-royal-hero')).toHaveAttribute('data-unified-backdrop', /.+/);

      // Standalone Patrika & Sacred Union headings, Second Scroll, and Floating Music UI must be absent
      await expect(page.getByRole('heading', { name: /^(Patrika|Sacred Union)$/i })).toHaveCount(0);
      await expect(page.locator('[data-testid="sacred-union-scroll"]')).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Music On|Play Music|Mute background music/i })).toHaveCount(0);

      await expect(page.locator('[data-testid="patrika-scroll"]')).toHaveAttribute(
        'data-scroll-state',
        'closed',
      );
      await expect(page.getByText(/Shri Mahendra Singh Rathore/)).not.toBeVisible();

      // Open Patrika scroll -> verify content appears -> fold -> reopen
      await page
        .locator('[data-testid="patrika-scroll"]')
        .getByRole('button', { name: /Tap to Open/i })
        .click();
      await expect(page.locator('[data-testid="patrika-scroll"]')).toHaveAttribute(
        'data-scroll-state',
        'open',
      );
      await expect(page.getByText(/Shri Mahendra Singh Rathore/)).toBeVisible({ timeout: 6000 });
      await expect(page.getByText(/18 February 2027/).first()).toBeVisible();

      await page
        .locator('[data-testid="patrika-scroll"]')
        .getByRole('button', { name: /^Fold Scroll$/i })
        .click();
      await expect(page.locator('[data-testid="patrika-scroll"]')).toHaveAttribute(
        'data-scroll-state',
        'closed',
      );
      await page
        .locator('[data-testid="patrika-scroll"]')
        .getByRole('button', { name: /Tap to Open/i })
        .click();
      await expect(page.locator('[data-testid="patrika-scroll"]')).toHaveAttribute(
        'data-scroll-state',
        'open',
      );

      // Grand Reception reflects Admin Card Designer Emerald theme & Reception card has its own illustration
      await expect(page.getByTestId('festivities-3d-carousel')).toBeVisible();
      await expect(
        page
          .getByTestId('festivities-3d-carousel')
          .locator('article', { hasText: 'Grand Reception' })
          .locator('svg[data-illustration="reception"]'),
      ).toHaveCount(1);
      await expect(
        page
          .getByTestId('festivities-3d-carousel')
          .locator('article', { hasText: 'Wedding Ceremony' })
          .locator('svg[data-illustration="wedding"]'),
      ).toHaveCount(1);
      await expect(page.getByTestId('grand-reception-card')).toBeVisible();
      await expect(page.getByTestId('grand-reception-card')).toHaveAttribute(
        'data-reception-theme',
        'emerald-gold',
      );

      // Illustrated Location Map Card + Directions + Copy Address
      await expect(page.getByTestId('illustrated-location-map-card')).toBeVisible();
      await expect(page.getByRole('link', { name: /Get Directions/i })).toBeVisible({
        timeout: 6000,
      });
      await page.getByRole('button', { name: /Copy Address/i }).click();
      await expect(page.getByRole('button', { name: /Address Copied/i })).toBeVisible();

      // Unified RSVP & Celebration Plan card renders and submits cleanly
      await expect(page.getByTestId('rsvp-invitation-card')).toBeVisible();
      await expect(page.getByTestId('celebration-plan-card')).toBeVisible();
      await page.getByRole('button', { name: /Increase adults/i }).click();
      await page.getByRole('button', { name: /Confirm RSVP/i }).click();
      await expect(page.getByText(/Your RSVP has been saved/i)).toBeVisible({ timeout: 10000 });

      // Closing Farewell Section
      await expect(page.getByTestId('wedding-closing-section')).toBeVisible();
      await expect(page.getByText(/We can't wait to celebrate with you/i)).toBeVisible();

      // Responsive overflow & Accessibility verification
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const critical = axeResults.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(critical).toEqual([]);
    } finally {
      if (createdEventId) {
        await request
          .delete(`/api/v1/events/${createdEventId}`, { headers: authHeaders })
          .catch(() => {});
      }
    }
  });
});
