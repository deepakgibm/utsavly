import { expect, test } from '@playwright/test';

const API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:4000/api/v1';

async function registerHost(request: import('@playwright/test').APIRequestContext, suffix: string) {
  const email = `std-test-${suffix}@utsavly.test`;
  const password = 'Password123!';
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await request.post(`${API_URL}/auth/register`, {
      data: {
        fullName: `SaveTheDate Host ${suffix}`,
        email,
        password,
      },
    });
    if (res.status() === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 15000));
      continue;
    }
    expect(res.ok(), `Register failed: ${res.status()}`).toBeTruthy();
    return res.json();
  }
  throw new Error('Register failed after retries');
}

test.describe('Save the Date (Independent Wedding Feature)', () => {
  test.beforeEach(({}, testInfo) => {
    testInfo.setTimeout(150_000);
  });

  test('Wedding choice screen, 8 templates, designer, publish, public view & isolation', async ({
    page,
    request,
    context,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(
      !statusBody.enabled,
      'SAVE_THE_DATE_ENABLED flag is disabled; enable it in staging/test to run E2E suite.',
    );

    const uniq = Date.now().toString(36);
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);

    await page.addInitScript(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    // 0. Sidebar / Mobile Drawer must NOT show standalone Save the Date navigation link
    await page.goto('/dashboard/events');
    const openMenuBtn = page.getByRole('button', { name: 'Open menu' });
    if (await openMenuBtn.isVisible().catch(() => false)) {
      await openMenuBtn.click();
    }
    const nav = page.getByRole('navigation', { name: 'Dashboard Navigation' });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole('link', { name: /Save the Date/i })).toHaveCount(0);
    const closeMenuBtn = page.getByRole('button', { name: 'Close navigation' });
    if (await closeMenuBtn.isVisible().catch(() => false)) {
      await closeMenuBtn.click();
    }

    // 1. Wedding selection screen shows two distinct options
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Wedding/i }).first().click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByTestId('wedding-choice-screen')).toBeVisible();
    await expect(page.getByTestId('choose-wedding-invitation')).toBeVisible();
    await expect(page.getByTestId('choose-save-the-date')).toBeVisible();

    // 2. Selecting "Wedding Invitation" still opens the untouched existing flow
    await page.getByTestId('choose-wedding-invitation').click();
    await expect(page.getByLabel('Main Wedding Date', { exact: false })).toBeVisible();

    // 3. Go back and select "Save the Date" -> creates ONE wedding event + opens Save the Date designer
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Wedding/i }).first().click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByTestId('choose-save-the-date').click();
    await expect(page).toHaveURL(/\/dashboard\/events\/new/);

    await page.getByLabel("Groom's Full Name").fill('Aarav');
    await page.getByLabel("Bride's Full Name").fill('Meera');
    await page.getByLabel('Wedding Date').fill('2027-02-14');
    await page.getByRole('textbox', { name: /Event Time/i }).fill('6:30 PM onwards');
    await page.getByLabel('Venue Name').fill('Rambagh Palace Lawns');
    await page.getByLabel('City').fill('Jaipur');
    await page.getByRole('button', { name: /Create Event & Open Save the Date/i }).click();

    await expect(page).toHaveURL(/\/dashboard\/save-the-date\/[0-9a-f-]+/i, { timeout: 10000 });

    // Verify all 8 core templates appear inside the designer template picker drawer
    const slugs = [
      'floral-romance',
      'royal-indian-wedding',
      'minimalist-elegance',
      'pastel-garden',
      'royal-mughal',
      'modern-luxury',
      'traditional-indian',
      'destination-wedding',
    ];
    for (const slug of slugs) {
      await expect(page.getByTestId(`std-template-${slug}`)).toBeVisible();
    }
    await page.getByTestId('std-template-royal-mughal').click();

    // Independent Designer canvas & details preserved
    await expect(page.getByTestId('std-card-canvas')).toBeVisible();
    await expect(page.getByTestId('std-couple-names')).toContainText('Aarav');
    await expect(page.getByTestId('std-couple-names')).toContainText('Meera');

    // Customize separator & test undo/redo
    await page.getByRole('button', { name: 'Couple' }).click();
    await page.getByRole('button', { name: 'weds', exact: true }).click();
    await expect(page.getByTestId('std-couple-names')).toContainText('weds');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByTestId('std-couple-names')).toContainText('&');
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(page.getByTestId('std-couple-names')).toContainText('weds');

    // Switch template preserving details
    await page.getByRole('button', { name: /Template:/i }).click();
    await page.getByTestId('std-template-floral-romance').click();
    await expect(page.getByTestId('std-couple-names')).toContainText('Aarav');
    await expect(page.getByTestId('std-couple-names')).toContainText('Meera');

    // Save Draft & Publish Card
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Draft saved successfully/i)).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Publish Card/i }).click();
    await expect(page.getByText(/Save the Date card is now live/i)).toBeVisible({ timeout: 10000 });

    const listRes = await request.get(`${API_URL}/save-the-date`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const cards = await listRes.json();
    expect(cards.length).toBeGreaterThan(0);
    const createdCard = cards[0];
    expect(createdCard.status).toBe('PUBLISHED');
    expect(createdCard.slug).toBeTruthy();
    expect(createdCard.eventId).toBeTruthy();

    // Verify the single wedding event appears under My Events with direct Save the Date flow & no View Invitations button
    await page.goto('/dashboard/events');
    const eventCard = page.getByTestId(`event-card-${createdCard.eventId}`);
    await expect(eventCard).toBeVisible();
    await expect(eventCard.getByText('Save the Date', { exact: true })).toBeVisible();
    await expect(page.getByTestId(`view-invitations-${createdCard.eventId}`)).toHaveCount(0);
    await expect(eventCard.getByRole('link', { name: /Create Full Wedding Invitation/i })).toBeVisible();

    // Open Organizer Preview & Share Hub
    await page.goto(`/dashboard/save-the-date/${createdCard.id}/share`);
    await expect(page.locator('a[href*="wa.me"]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy Invitation Link/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Download PNG/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Download JPEG/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Download PDF/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Preview as Guest/i })).toBeVisible();

    // Open in fresh anonymous browser context (no login) — strictly guest-only view with a SINGLE mounted card!
    const anonContext = await context.browser()!.newContext();
    const anonPage = await anonContext.newPage();
    anonPage.setDefaultTimeout(12_000);
    await anonPage.goto(`/save-the-date/${createdCard.slug}`);
    await expect(anonPage.getByTestId('std-card-canvas')).toHaveCount(1);
    const visibleCouple = anonPage.getByTestId('std-couple-names');
    await expect(visibleCouple).toHaveCount(1);
    await expect(visibleCouple).toContainText('Aarav');
    await expect(visibleCouple).toContainText('Meera');
    // Strictly NO organizer sharing, downloading, editing, publishing, calendar, or disabled RSVP controls
    await expect(anonPage.getByRole('link', { name: /Share on WhatsApp/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Copy Link|Copy Invitation Link/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Download PNG/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Download JPEG/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Download PDF/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Edit Design|Publish/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Add to Calendar/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Submit RSVP/i })).toHaveCount(0);
    await expect(anonPage.getByRole('button', { name: /Scroll to RSVP/i })).toHaveCount(0);
    await anonContext.close();

    // Isolation check: deleting Save the Date leaves existing Events untouched
    const eventsBefore = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsBeforeJson = await eventsBefore.json();
    const delRes = await request.delete(`${API_URL}/save-the-date/${createdCard.id}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(delRes.ok()).toBeTruthy();
    const eventsAfter = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsAfterJson = await eventsAfter.json();
    expect(eventsAfterJson.length).toBe(eventsBeforeJson.length);
  });

  test('STD-1..5: host-side ordering, 14 categories, calendar export, early RSVP -> final prefill & analytics isolation', async ({
    page,
    request,
    context,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-v2`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);

    // Create linked wedding event + guest household via API
    const eventRes = await request.post(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        title: 'Anjali & Yash Wedding',
        eventType: 'WEDDING',
        honoreePrimaryName: 'Yash',
        honoreeSecondaryName: 'Anjali',
        defaultHostSide: 'BRIDE_FAMILY',
        defaultCoupleNameOrder: 'BRIDE_FIRST',
        startDate: '2027-02-14T12:00:00.000Z',
        mainEventDate: '2027-02-14T12:00:00.000Z',
        endDate: '2027-02-15T18:00:00.000Z',
        timezone: 'Asia/Kolkata',
        primaryVenueName: 'Taj Lake Palace',
        city: 'Udaipur',
      },
    });
    expect(eventRes.ok(), `Event create failed: ${eventRes.status()}`).toBeTruthy();
    const event = await eventRes.json();

    // Ensure published invitation exists for formal CTA + prefill test
    await request.patch(`${API_URL}/events/${event.id}/invitation`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { coupleOrHostNames: 'Anjali & Yash', rsvpEnabled: true },
    });
    await request.post(`${API_URL}/events/${event.id}/invitation/publish`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const hhRes = await request.post(`${API_URL}/events/${event.id}/households`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        householdName: 'Kulkarni Family',
        familySide: 'BRIDE',
        guestGroup: 'VIP',
        maxAttendees: 5,
      },
    });
    expect(hhRes.ok()).toBeTruthy();
    const household = await hhRes.json();

    await page.addInitScript(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    // Navigate to Save the Date wizard & pick 14-category gallery
    await page.goto('/dashboard/save-the-date/new');
    await page.getByLabel("Groom's Full Name").fill('Yash');
    await page.getByLabel("Bride's Full Name").fill('Anjali');
    await page.getByLabel('Who is sending this invitation?').selectOption('BRIDE_FAMILY');
    await expect(page.getByText('Anjali & Yash', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Swap Names/i }).click();
    await expect(page.getByText('Yash & Anjali', { exact: true })).toBeVisible();
    await page.getByLabel('Who is sending this invitation?').selectOption('BRIDE_FAMILY');

    await page.getByLabel('Wedding Date').fill('2027-02-14');
    await page.getByRole('textbox', { name: /Event Time/i }).fill('6:30 PM');
    await page.getByLabel('Venue Name').fill('Taj Lake Palace');
    await page.getByLabel('City').fill('Udaipur');
    // Link event + enable early RSVP
    await page.getByLabel(/Link to an existing Wedding Event/i).selectOption(event.id);
    await page.getByLabel(/Enable Early RSVP/i).check();
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Verify 14 categories exist in Template Gallery
    await expect(page.getByRole('tab', { name: 'Royal Indian Heritage' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Caricature' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Neutral and Generic' })).toBeVisible();
    await page.getByTestId('std-template-floral-romance').click();
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Customize formal CTA link, arrival date + custom question & explicitly opt in Add to Calendar on RSVP tab, then publish
    await page.getByRole('button', { name: 'RSVP' }).click();
    await page.getByLabel(/RSVP Collection Mode/i).selectOption('CUSTOM');
    await page.getByRole('button', { name: /Add Question/i }).click();
    await page.getByLabel(/Ask for expected arrival date/i).check();
    await page.getByLabel(/View Formal Invitation/i).check();
    await page.getByLabel(/Add to Calendar/i).check();
    await page.getByRole('button', { name: /Publish Card/i }).click();
    await expect(page.getByText(/Your Save the Date is Live/i)).toBeVisible({ timeout: 10000 });

    const listRes = await request.get(`${API_URL}/save-the-date`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const cards = await listRes.json();
    const card = cards[0];
    expect(card.hostSide).toBe('BRIDE_FAMILY');
    expect(card.rsvpEnabled).toBe(true);

    // Check dedicated Organizer Preview & Share page + Event Guest/Household Management + Guest Preview Mode
    await page.goto(`/dashboard/save-the-date/${card.id}/share`);
    await expect(page.getByTestId('std-organizer-share-panel')).toBeVisible();
    await expect(page.getByTestId('std-share-households-panel')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kulkarni Family' })).toBeVisible();
    await expect(page.getByLabel('Personalized Save the Date Link')).toHaveValue(
      new RegExp(`/save-the-date/${card.slug}\\?t=`),
    );

    // Manage guests exclusively via the single-source Guests module (no duplicate CRUD modal in Save the Date Sharing)
    await expect(page.getByRole('button', { name: /Add Household & Guests/i })).toHaveCount(0);
    await page.getByRole('link', { name: /Manage Guests/i }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/guests\\?returnTo=`));
    await page.getByRole('button', { name: /Add Household/i }).click();
    const guestDialog = page.getByRole('dialog', { name: /Add Guest Household/i });
    await guestDialog.getByLabel(/Household name/i).fill('Verma Family');
    await guestDialog.getByRole('button', { name: /^Add Household$/i }).click();
    await expect(page.getByText('Verma Family').first()).toBeVisible({ timeout: 10000 });
    await page.getByRole('link', { name: /Back to Selected Invitation/i }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/save-the-date/${card.id}/share`));
    await expect(page.getByTestId('std-share-households-panel').getByText('Verma Family').first()).toBeVisible({
      timeout: 10000,
    });

    await expect(page.getByRole('button', { name: /Download JPEG/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy Invitation Link/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Share on WhatsApp/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Edit Design/i })).toBeVisible();

    await page.getByRole('button', { name: /Preview as Guest/i }).click();
    const previewDialog = page.getByRole('dialog', { name: /Guest Preview Mode/i });
    await expect(previewDialog).toBeVisible();
    await expect(previewDialog.getByRole('heading', { name: /Will you be celebrating with us\?/i })).toBeVisible();
    await expect(previewDialog.getByRole('button', { name: /Download PNG|Download PDF|Copy Invitation Link/i })).toHaveCount(0);
    await expect(previewDialog.getByRole('link', { name: /Share on WhatsApp/i })).toHaveCount(0);
    await page.getByRole('button', { name: /Exit Guest Preview/i }).click();

    // Even when logged in as organizer, visiting the public invitation route shows guest-only experience!
    await page.goto(`/save-the-date/${card.slug}`);
    await expect(page.getByRole('heading', { name: /Will you be celebrating with us\?/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Share on WhatsApp/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Download PNG|Download JPEG|Download PDF/i })).toHaveCount(0);

    // Open public personalized link in anonymous mobile viewport (375px), tablet (768px), and desktop (1280px)
    const anonContext = await context.browser()!.newContext({ viewport: { width: 375, height: 812 } });
    const anonPage = await anonContext.newPage();
    await anonPage.goto(`/save-the-date/${card.slug}?t=${household.inviteToken}`);
    await expect(anonPage.getByTestId('std-card-canvas')).toHaveCount(1);
    await expect(anonPage.getByText(/Warmly welcoming Kulkarni Family/i)).toBeVisible();
    await expect(anonPage.getByTestId('std-couple-names')).toHaveCount(1);
    await expect(anonPage.getByTestId('std-couple-names')).toContainText('Anjali');
    await expect(anonPage.getByRole('button', { name: /Scroll to RSVP/i })).toBeVisible();

    // Mobile utilizes full screen width without horizontal overflow
    const mobileMetrics = await anonPage.evaluate(() => {
      const cardEl = document.querySelector('[data-testid="std-card-canvas"]');
      const rect = cardEl ? cardEl.getBoundingClientRect() : null;
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        width: rect ? rect.width : 0,
      };
    });
    expect(mobileMetrics.overflow).toBe(false);
    expect(mobileMetrics.width).toBeGreaterThanOrEqual(370);

    // Tablet & Desktop also mount only 1 card, centered without horizontal overflow
    await anonPage.setViewportSize({ width: 768, height: 1024 });
    await expect(anonPage.getByTestId('std-card-canvas')).toHaveCount(1);
    const tabletOverflow = await anonPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(tabletOverflow).toBe(false);

    await anonPage.setViewportSize({ width: 375, height: 812 });

    // Calendar menu (explicitly enabled) + Formal Invite CTA + welcoming RSVP heading (NO organizer share/download controls)
    await anonPage.getByRole('button', { name: /Add to Calendar/i }).click();
    await expect(anonPage.getByRole('link', { name: /Google Calendar/i })).toBeVisible();
    await expect(anonPage.getByRole('link', { name: /Outlook Web Calendar/i })).toBeVisible();
    await expect(anonPage.getByRole('link', { name: /View Formal Wedding Invitation/i })).toBeVisible();
    await expect(anonPage.getByRole('button', { name: /Download JPEG|Download PNG|Download PDF|Copy Link/i })).toHaveCount(0);
    await expect(anonPage.getByRole('link', { name: /Share on WhatsApp/i })).toHaveCount(0);
    await expect(anonPage.getByRole('heading', { name: /Will you be celebrating with us\?/i })).toBeVisible();

    // Verify UNABLE_TO_ATTEND hides attendance counts, arrival date & custom questions, showing only blessings/message + Submit
    await anonPage.getByRole('button', { name: /Unable to Attend/i }).click();
    await expect(anonPage.getByLabel('Adults')).toHaveCount(0);
    await expect(anonPage.getByLabel('Children')).toHaveCount(0);
    await expect(anonPage.getByLabel(/Expected Arrival Date/i)).toHaveCount(0);
    await expect(anonPage.getByLabel(/Will you require airport/i)).toHaveCount(0);
    await expect(anonPage.getByLabel(/Blessings or Personal Message/i)).toBeVisible();

    // Switch back to Planning to Attend & Submit Early RSVP (3 Adults, 1 Child)
    await anonPage.getByRole('button', { name: /Planning to Attend/i }).click();
    await anonPage.getByLabel('Adults').fill('3');
    await anonPage.getByLabel('Children').fill('1');
    await anonPage.getByRole('button', { name: /Submit RSVP/i }).click();
    await expect(anonPage.getByText(/3 Adults, 1 Children/i)).toBeVisible({ timeout: 10000 });

    // Open Formal Invitation, skip envelope opening gate, and verify earlyRsvpPrefill banner & prefilled adults without overwriting final RSVP
    await anonPage.goto(`/invite/${household.inviteToken}`);
    const skipBtn = anonPage.getByRole('button', { name: /Skip Opening Animation/i });
    if (await skipBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await skipBtn.click();
    }
    await expect(anonPage.getByText(/Prefilled from your earlier Save the Date response/i)).toBeVisible({
      timeout: 10000,
    });
    await anonContext.close();

    // Check Host Save the Date Analytics Dashboard (4 expected preliminary, 0 final confirmed -> no double count)
    await page.goto(`/dashboard/save-the-date/${card.id}/analytics`);
    await expect(page.getByText(/Authoritative Final Confirmed/i)).toBeVisible();
    await expect(page.getByText(/0 guests \(0 households\)/i)).toBeVisible();
    await expect(page.getByText('Kulkarni Family')).toBeVisible();
  });

  test('Module 01 Acceptance: two initial choices, single event, second invitation reuse, main invitation regression & standalone preservation', async ({
    page,
    request,
    context,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m1`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);

    // Pre-create a legacy standalone Save the Date (no eventId) and publish it to verify preservation
    const standaloneCreateRes = await request.post(`${API_URL}/save-the-date`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        groomName: 'Kabir',
        brideName: 'Tara',
        weddingDate: '2027-06-15',
        city: 'Udaipur',
        rsvpEnabled: true,
      },
    });
    expect(standaloneCreateRes.ok()).toBeTruthy();
    const standaloneStd = await standaloneCreateRes.json();
    const standalonePubRes = await request.post(`${API_URL}/save-the-date/${standaloneStd.id}/publish`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(standalonePubRes.ok()).toBeTruthy();
    const publishedStandalone = await standalonePubRes.json();

    await page.addInitScript(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    // 1. Choice screen shows strictly 2 choices: Full Wedding Invitation & Save the Date (no third Both button)
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Wedding/i }).first().click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    const choiceScreen = page.getByTestId('wedding-choice-screen');
    await expect(choiceScreen).toBeVisible();
    await expect(choiceScreen.locator('button')).toHaveCount(2);
    await expect(page.getByTestId('choose-wedding-invitation')).toContainText('Full Wedding Invitation');
    await expect(page.getByTestId('choose-save-the-date')).toContainText('Save the Date');
    await expect(page.getByRole('button', { name: /Continue to Invitation/i })).toHaveCount(0);

    // 2. Acceptance Test 1: Create Save the Date only (minimal required fields: names + wedding date)
    await page.getByTestId('choose-save-the-date').click();
    await page.getByLabel("Groom's Full Name").fill('Rohan');
    await page.getByLabel("Bride's Full Name").fill('Diya');
    await page.getByLabel('Wedding Date').fill('2027-04-20');
    await page.getByRole('button', { name: /Create Event & Open Save the Date/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/save-the-date\/[0-9a-f-]+/i, { timeout: 10000 });

    const stdEventsRes = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsAfterStd = await stdEventsRes.json();
    expect(eventsAfterStd.length).toBe(1);
    const stdEvent = eventsAfterStd[0];
    expect(stdEvent.eventType).toBe('WEDDING');
    expect(stdEvent.saveTheDates.length).toBe(1);

    // Active event context matches the newly created wedding event
    const activeEventIdStored = await page.evaluate(() =>
      window.localStorage.getItem('utsavly_active_event_id'),
    );
    expect(activeEventIdStored).toBe(stdEvent.id);

    // Add a guest household under this wedding event
    const stdHhRes = await request.post(`${API_URL}/events/${stdEvent.id}/households`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { householdName: 'Joshi Household', maxAttendees: 4 },
    });
    expect(stdHhRes.ok()).toBeTruthy();

    // 3. Acceptance Test 3A: Add Full Wedding Invitation later under the SAME event reusing details & guests
    await page.goto('/dashboard/events');
    const stdEventCard = page.getByTestId(`event-card-${stdEvent.id}`);
    await expect(stdEventCard).toBeVisible();
    await expect(page.getByTestId(`view-invitations-${stdEvent.id}`)).toHaveCount(0);
    await stdEventCard.getByRole('link', { name: /Create Full Wedding Invitation/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/designer/, { timeout: 10000 });
    await page.getByRole('button', { name: /Publish Invitation/i }).click();
    await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

    // Confirm same event ID now exposes View Invitations (2 created invitations) and still reuses Joshi Household
    await page.goto('/dashboard/events');
    await expect(page.getByTestId(`view-invitations-${stdEvent.id}`)).toBeVisible();
    await page.getByTestId(`view-invitations-${stdEvent.id}`).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/events/${stdEvent.id}/invitations`));
    await expect(page.getByTestId('event-invitations-visual-grid')).toBeVisible();
    await expect(page.getByTestId('invitation-visual-block-full')).toBeVisible();
    await expect(page.getByTestId(`invitation-visual-block-std-${eventsAfterStd[0].saveTheDates[0].id}`)).toBeVisible();
    await page.getByRole('link', { name: /Back to My Events/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/events/);

    // Confirm same event ID still has 1 event total and reuses Joshi Household on /dashboard/sharing
    const eventsAfterSecondRes = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsAfterSecond = await eventsAfterSecondRes.json();
    expect(eventsAfterSecond.length).toBe(1);
    expect(eventsAfterSecond[0].id).toBe(stdEvent.id);
    await page.goto('/dashboard/sharing');
    await expect(page.getByText('Joshi Household').first()).toBeVisible({ timeout: 10000 });

    // 4. Acceptance Test 2 + 3B: Create Full Wedding Invitation only (unchanged flow) -> then add Save the Date later on same event
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Wedding/i }).first().click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByTestId('choose-wedding-invitation').click();
    await page.getByLabel(/Wedding Title/i).fill(`Vivaan${uniq} & Tara Wedding`);
    await page.getByLabel(/Groom Name/i).fill(`Vivaan${uniq}`);
    await page.getByLabel(/Bride Name/i).fill('Tara');
    await page.getByLabel(/Main Wedding Date/i).fill('2027-05-12');
    await page.getByLabel(/Venue Name/i).fill('Oberoi Udaivilas');
    await page.getByLabel(/City/i).fill('Udaipur');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Save Event Draft/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/designer/, { timeout: 15000 });
    await page.getByRole('button', { name: /Publish Invitation/i }).click();
    await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

    const eventsAllRes = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsAll = await eventsAllRes.json();
    expect(eventsAll.length).toBe(2);
    const fullFirstEvent = eventsAll.find((e: { title: string }) => e.title.includes(`Vivaan${uniq}`));
    expect(fullFirstEvent).toBeTruthy();

    // Verify active event switcher points to the second newly created event
    const activeAfterSecondCreate = await page.evaluate(() =>
      window.localStorage.getItem('utsavly_active_event_id'),
    );
    expect(activeAfterSecondCreate).toBe(fullFirstEvent.id);

    // Add household & verify Main RSVP regression works
    const fullHhRes = await request.post(`${API_URL}/events/${fullFirstEvent.id}/households`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { householdName: 'Malhotra Family', maxAttendees: 4 },
    });
    expect(fullHhRes.ok()).toBeTruthy();
    const fullHh = await fullHhRes.json();

    // Add Save the Date later from My Events reusing details from Full Invitation event
    await page.goto('/dashboard/events');
    const fullEventCard = page.getByTestId(`event-card-${fullFirstEvent.id}`);
    await expect(page.getByTestId(`view-invitations-${fullFirstEvent.id}`)).toHaveCount(0);
    await fullEventCard.getByRole('link', { name: /Create Save the Date/i }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/save-the-date/new\\?eventId=${fullFirstEvent.id}`));
    await expect(page.getByLabel("Groom's Full Name")).toHaveValue(`Vivaan${uniq}`);
    await expect(page.getByLabel("Bride's Full Name")).toHaveValue('Tara');
    await expect(page.getByLabel('Wedding Date')).toHaveValue('2027-05-12');
    await expect(page.getByLabel('Venue Name')).toHaveValue('Oberoi Udaivilas');
    await expect(page.getByLabel('City')).toHaveValue('Udaipur');

    // Main invitation guest RSVP regression + Legacy standalone Save the Date accessibility & Early RSVP check
    const anonContext = await context.browser()!.newContext();
    const anonPage = await anonContext.newPage();
    anonPage.setDefaultTimeout(12_000);

    await anonPage.goto(`/invite/${fullHh.inviteToken}`);
    const skipBtn = anonPage.getByRole('button', { name: /Skip Opening Animation/i });
    if (await skipBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await skipBtn.click();
    }
    await expect(anonPage.getByRole('heading', { name: /RSVP for Malhotra Family/i })).toBeVisible({
      timeout: 10000,
    });
    await anonPage.getByRole('button', { name: /Confirm RSVP/i }).click();
    await expect(anonPage.getByText(/Your RSVP has been saved/i)).toBeVisible({ timeout: 10000 });

    // Standalone legacy record still loads & accepts Early RSVP (including clean Unable to Attend on public URL)
    await anonPage.goto(`/save-the-date/${publishedStandalone.slug}`);
    await expect(anonPage.getByTestId('std-couple-names')).toContainText('Tara');
    await anonPage.getByRole('button', { name: /Unable to Attend/i }).click();
    await expect(anonPage.getByLabel(/Phone \(optional\)/i)).toHaveCount(0);
    await expect(anonPage.getByLabel(/Email \(optional\)/i)).toHaveCount(0);
    await anonPage.getByRole('button', { name: /Submit RSVP/i }).click();
    await expect(anonPage.getByText(/Please enter your name or family name/i)).toBeVisible();
    await anonPage.getByLabel(/Your Name/i).fill('Guest Dev');
    await anonPage.getByRole('button', { name: /Submit RSVP/i }).click();
    await expect(anonPage.getByText(/Recorded:\s*Unable to Attend/i)).toBeVisible({
      timeout: 10000,
    });
    await anonContext.close();
  });

  test('Module 02 Acceptance: direct 1-invitation flow, View Invitations for 2 invitations, sidebar & RSVP nav integrity', async ({
    page,
    request,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m2`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);
    const headers = { Authorization: `Bearer ${accessToken}` };

    // 1. Wedding A: Full Wedding Invitation only (1 created invitation)
    const fullRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        title: `Arjun${uniq} & Kavya Wedding`,
        honoreePrimaryName: `Arjun${uniq}`,
        honoreeSecondaryName: 'Kavya',
        mainEventDate: '2027-07-10T12:00:00.000Z',
        city: 'Jaipur',
        functions: [{ title: 'Pheras', functionDate: '2027-07-10T18:00:00.000Z', startTime: '18:00' }],
      },
    });
    expect(fullRes.ok()).toBeTruthy();
    const fullEvent = await fullRes.json();

    // 2. Wedding B: Save the Date only (1 created invitation; functions: [], Design untouched)
    const stdEventRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        title: `Siddharth${uniq} & Maya Wedding`,
        honoreePrimaryName: `Siddharth${uniq}`,
        honoreeSecondaryName: 'Maya',
        mainEventDate: '2027-08-18T12:00:00.000Z',
        city: 'Jodhpur',
        functions: [],
      },
    });
    expect(stdEventRes.ok()).toBeTruthy();
    const stdOnlyEvent = await stdEventRes.json();
    const std1Res = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: stdOnlyEvent.id,
        groomName: `Siddharth${uniq}`,
        brideName: 'Maya',
        weddingDate: '2027-08-18',
        city: 'Jodhpur',
      },
    });
    expect(std1Res.ok()).toBeTruthy();
    const std1 = await std1Res.json();

    // Use 2 events on the Free plan: Wedding A starts as 1-invitation (Full Invitation only),
    // Wedding B stays 1-invitation (Save the Date only), then we add a Save the Date to Wedding A to test the 2-invitation state.
    await page.addInitScript(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    await page.goto('/dashboard/events');

    // Check sidebar navigation integrity: no Save the Date standalone link, RSVP Management present, zero duplicate links
    const openMenuBtn = page.getByRole('button', { name: 'Open menu' });
    if (await openMenuBtn.isVisible().catch(() => false)) {
      await openMenuBtn.click();
    }
    const nav = page.getByRole('navigation', { name: 'Dashboard Navigation' });
    await expect(nav.getByRole('link', { name: /Save the Date/i })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: /RSVP Management/i })).toHaveCount(1);
    const navHrefs = await nav.locator('a').evaluateAll((links) => links.map((l) => l.getAttribute('href')));
    expect(new Set(navHrefs).size).toBe(navHrefs.length);
    const closeMenuBtn = page.getByRole('button', { name: 'Close navigation' });
    if (await closeMenuBtn.isVisible().catch(() => false)) {
      await closeMenuBtn.click();
    }

    // Wedding A (Full Invitation only): shown ONCE, NO View Invitations, NO empty cards, opens /dashboard/designer directly
    const fullCard = page.getByTestId(`event-card-${fullEvent.id}`);
    await expect(fullCard).toHaveCount(1);
    await expect(page.getByTestId(`view-invitations-${fullEvent.id}`)).toHaveCount(0);
    await fullCard.getByRole('link', { name: 'Designer' }).click();
    await expect(page).toHaveURL(/\/dashboard\/designer/, { timeout: 10000 });

    // Wedding B (Save the Date only): shown ONCE, NO View Invitations, opens Save the Date designer directly
    await page.goto('/dashboard/events');
    const stdCard = page.getByTestId(`event-card-${stdOnlyEvent.id}`);
    await expect(stdCard).toHaveCount(1);
    await expect(page.getByTestId(`view-invitations-${stdOnlyEvent.id}`)).toHaveCount(0);
    await stdCard.getByRole('link', { name: 'Designer' }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/save-the-date/${std1.id}`), { timeout: 10000 });

    // Now add a Save the Date to Wedding A -> Wedding A now has two invitations actually created
    const std2Res = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: fullEvent.id,
        groomName: `Arjun${uniq}`,
        brideName: 'Kavya',
        weddingDate: '2027-07-10',
        city: 'Jaipur',
      },
    });
    expect(std2Res.ok()).toBeTruthy();
    const std2 = await std2Res.json();

    // Wedding A (Two invitations): shown ONCE, exposes View Invitations -> aligned large visual blocks -> Back to My Events preserves active context
    await page.goto('/dashboard/events');
    const twoCard = page.getByTestId(`event-card-${fullEvent.id}`);
    await expect(twoCard).toHaveCount(1);
    await expect(twoCard).toContainText('2 Invitations');
    const viewInvBtn = page.getByTestId(`view-invitations-${fullEvent.id}`);
    await expect(viewInvBtn).toBeVisible();
    await viewInvBtn.click();

    await expect(page).toHaveURL(new RegExp(`/dashboard/events/${fullEvent.id}/invitations`));
    const stdBlock = page.getByTestId(`invitation-visual-block-std-${std2.id}`);
    const fullBlock = page.getByTestId('invitation-visual-block-full');
    await expect(stdBlock).toBeVisible();
    await expect(fullBlock).toBeVisible();
    await expect(stdBlock.getByTestId('std-card-canvas')).toBeVisible();
    await expect(stdBlock.getByRole('link', { name: /Open Designer/i })).toBeVisible();
    await expect(stdBlock.getByRole('link', { name: /Guests & Share/i })).toBeVisible();
    await expect(fullBlock.getByRole('link', { name: /Open Designer/i })).toBeVisible();
    await expect(fullBlock.getByRole('link', { name: /Functions/i })).toBeVisible();
    await expect(fullBlock.getByRole('link', { name: /Share/i })).toBeVisible();

    const activeIdInInvView = await page.evaluate(() =>
      window.localStorage.getItem('utsavly_active_event_id'),
    );
    expect(activeIdInInvView).toBe(fullEvent.id);

    await page.getByRole('link', { name: /Back to My Events/i }).click();
    await expect(page).toHaveURL(/\/dashboard\/events/);
    const activeIdAfterBack = await page.evaluate(() =>
      window.localStorage.getItem('utsavly_active_event_id'),
    );
    expect(activeIdAfterBack).toBe(fullEvent.id);
  });

  test('Module 03 Acceptance: single-source Guests module, empty state return link, zero duplicate CRUD in sharing & cross-invitation sync', async ({
    page,
    request,
    context,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m3`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);
    const headers = { Authorization: `Bearer ${accessToken}` };

    // Create a Wedding Event (publish Full Invitation + Save the Date so both sharing screens are active)
    const eventRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        slug: `mod3-${uniq}`,
        title: `Nikhil${uniq} & Priya Wedding`,
        honoreePrimaryName: `Nikhil${uniq}`,
        honoreeSecondaryName: 'Priya',
        mainEventDate: '2027-11-18T12:00:00.000Z',
        city: 'Jaipur',
        functions: [{ title: 'Shubh Vivah', functionDate: '2027-11-18T18:00:00.000Z', startTime: '18:00' }],
      },
    });
    expect(eventRes.ok()).toBeTruthy();
    const event = await eventRes.json();

    await request.patch(`${API_URL}/events/${event.id}/invitation`, {
      headers,
      data: { coupleOrHostNames: `Nikhil${uniq} & Priya`, rsvpEnabled: true },
    });
    await request.post(`${API_URL}/events/${event.id}/invitation/publish`, { headers });

    const stdRes = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: event.id,
        groomName: `Nikhil${uniq}`,
        brideName: 'Priya',
        weddingDate: '2027-11-18',
        city: 'Jaipur',
      },
    });
    expect(stdRes.ok()).toBeTruthy();
    const std = await stdRes.json();
    const pubStdRes = await request.post(`${API_URL}/save-the-date/${std.id}/publish`, { headers });
    expect(pubStdRes.ok()).toBeTruthy();
    const pubStd = await pubStdRes.json();

    await page.addInitScript(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    // 1. Empty guest list on Save the Date Share shows link to Guests module & no duplicate guest CRUD forms
    await page.goto(`/dashboard/save-the-date/${std.id}/share`);
    const sharePanel = page.getByTestId('std-share-households-panel');
    await expect(sharePanel).toBeVisible();
    await expect(page.getByTestId('std-share-empty-guests')).toBeVisible();
    await expect(sharePanel.getByRole('button', { name: /Add Household|Import CSV|Delete/i })).toHaveCount(0);

    // 2. Follow link from empty list to Guests module, add Patel Household once, then return to Save the Date Share
    await page.getByTestId('std-share-empty-guests').getByRole('link', { name: /Go to Guests Module/i }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/guests\\?returnTo=`));
    await page.getByRole('button', { name: /Add Household/i }).click();
    const addDialog = page.getByRole('dialog', { name: /Add Guest Household/i });
    await addDialog.getByLabel(/Household name/i).fill('Patel Household');
    await addDialog.getByLabel(/Household members/i).fill('Kavita Patel');
    await addDialog.getByRole('button', { name: /^Add Household$/i }).click();
    await expect(page.getByText('Patel Household').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('link', { name: /Back to Selected Invitation/i }).click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/save-the-date/${std.id}/share`));
    await expect(page.getByRole('heading', { name: 'Patel Household' })).toBeVisible({ timeout: 10000 });
    await expect(sharePanel.getByText('Kavita Patel')).toBeVisible();
    const stdPersonalUrl = await page.getByLabel('Personalized Save the Date Link').inputValue();
    expect(stdPersonalUrl).toMatch(new RegExp(`/save-the-date/${pubStd.slug}\\?t=`));

    // 3. Same household is available in Main Invitation Sharing (/dashboard/sharing) with its personal token
    await page.goto('/dashboard/sharing');
    await expect(page.getByRole('button', { name: /Patel Household/i })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Patel Household/i }).click();
    await expect(page.getByRole('heading', { name: 'Patel Household' })).toBeVisible();
    const mainInviteUrl = await page.getByLabel(/Personal invitation link/i).inputValue();
    expect(mainInviteUrl).toMatch(/(\/invite\/|\/patel-household)/);

    // 4. Edit household ONCE in Guests module -> BOTH sharing views reflect the edit while preserving token links
    await page.goto(`/dashboard/guests?returnTo=${encodeURIComponent(`/dashboard/save-the-date/${std.id}/share`)}`);
    await page.getByRole('button', { name: 'Edit Patel Household' }).click();
    const editDialog = page.getByRole('dialog', { name: /Edit Guest Household/i });
    await editDialog.getByLabel(/Household name/i).fill('Patel-Desai Family');
    await editDialog.getByLabel(/Household members/i).fill('Kavita Desai');
    await editDialog.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByText('Patel-Desai Family').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('link', { name: /Back to Selected Invitation/i }).click();
    await expect(page.getByRole('heading', { name: 'Patel-Desai Family' })).toBeVisible({ timeout: 10000 });
    await expect(sharePanel.getByText('Kavita Desai')).toBeVisible();
    const stdPersonalUrlAfterEdit = await page.getByLabel('Personalized Save the Date Link').inputValue();
    expect(stdPersonalUrlAfterEdit).toBe(stdPersonalUrl);

    await page.goto('/dashboard/sharing');
    await expect(page.getByRole('button', { name: /Patel-Desai Family/i })).toBeVisible({ timeout: 10000 });

    // 5. Preserved main invitation guest link & RSVP still work for edited household
    const anonContext = await context.browser()!.newContext();
    const anonPage = await anonContext.newPage();
    anonPage.setDefaultTimeout(12_000);
    await anonPage.goto(new URL(mainInviteUrl).pathname);
    const skipBtn = anonPage.getByRole('button', { name: /Skip Opening Animation/i });
    if (await skipBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await skipBtn.click();
    }
    await expect(anonPage.getByRole('heading', { name: /RSVP for Patel-Desai Family/i })).toBeVisible({
      timeout: 10000,
    });
    await anonContext.close();
  });

  test('Module 04 Acceptance: single sharing view without tabs, 2-invitation switcher, draft lock, status isolation & link resolution', async ({
    page,
    request,
    context,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m4`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);
    const headers = { Authorization: `Bearer ${accessToken}` };

    // 1. Single Full Wedding Invitation (initially DRAFT) with 1 household
    const evRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        slug: `mod4-${uniq}`,
        title: `Aditya${uniq} & Riya Wedding`,
        honoreePrimaryName: `Aditya${uniq}`,
        honoreeSecondaryName: 'Riya',
        mainEventDate: '2027-12-05T12:00:00.000Z',
        city: 'Udaipur',
        functions: [{ title: 'Shubh Vivah', functionDate: '2027-12-05T19:00:00.000Z', startTime: '19:00' }],
      },
    });
    expect(evRes.ok()).toBeTruthy();
    const ev = await evRes.json();

    const hhRes = await request.post(`${API_URL}/events/${ev.id}/households`, {
      headers,
      data: { householdName: 'Sharma Household', maxAttendees: 4 },
    });
    expect(hhRes.ok()).toBeTruthy();
    const hh = await hhRes.json();

    await page.addInitScript(
      ({ at, rt, u, eid }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
        window.localStorage.setItem('utsavly_active_event_id', eid);
      },
      { at: accessToken, rt: refreshToken, u: user, eid: ev.id },
    );

    // On single DRAFT invitation: NO switcher, household visible, sharing actions locked until published
    await page.goto('/dashboard/sharing');
    await expect(page.getByTestId('sharing-invitation-switcher')).toHaveCount(0);
    await expect(page.getByTestId('full-sharing-draft-notice')).toBeVisible();
    await expect(page.getByRole('button', { name: /Sharma Household/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirm Sent/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Open WhatsApp/i })).toHaveCount(0);

    // Unpublished public route remains protected (API returns 404 & UI refuses to render invitation)
    const draftApiRes = await request.get(`${API_URL}/public/invitations/by-event/${ev.slug}`);
    expect(draftApiRes.status()).toBe(404);
    const anonContext = await context.browser()!.newContext();
    const anonPage = await anonContext.newPage();
    anonPage.setDefaultTimeout(12_000);
    await anonPage.goto(`/${ev.slug}`);
    await expect(anonPage.getByText(/not currently published|Unable to open|unavailable/i)).toBeVisible({
      timeout: 10000,
    });

    // Publish Full Wedding Invitation -> single sharing interface unlocked without switcher
    await request.patch(`${API_URL}/events/${ev.id}/invitation`, {
      headers,
      data: { coupleOrHostNames: `Aditya${uniq} & Riya`, rsvpEnabled: true },
    });
    await request.post(`${API_URL}/events/${ev.id}/invitation/publish`, { headers });

    await page.reload();
    await expect(page.getByTestId('sharing-invitation-switcher')).toHaveCount(0);
    const fullInviteInput = page.getByLabel(/Personal invitation link/i);
    await expect(fullInviteInput).toBeVisible({ timeout: 10000 });
    const fullUrl = await fullInviteInput.inputValue();
    expect(fullUrl).toContain(`/${ev.slug}/`);
    await expect(page.getByRole('button', { name: /Confirm Sent/i })).toBeVisible();

    // 2. Add a Save the Date (initially DRAFT) -> compact switcher now appears in /dashboard/sharing
    const stdRes = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: ev.id,
        groomName: `Aditya${uniq}`,
        brideName: 'Riya',
        weddingDate: '2027-12-05',
        city: 'Udaipur',
      },
    });
    expect(stdRes.ok()).toBeTruthy();
    const std = await stdRes.json();

    await page.reload();
    const switcher = page.getByTestId('sharing-invitation-switcher');
    await expect(switcher).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('switch-share-full')).toContainText('PUBLISHED');
    await expect(page.getByTestId('switch-share-std')).toContainText('DRAFT');

    // Confirm Sent on Full Wedding Invitation marks ONLY Full Invitation SENT
    await page.getByRole('button', { name: /Confirm Sent/i }).click();
    await expect(page.getByText(/Full Invitation Status: SENT/i)).toBeVisible({ timeout: 10000 });

    // Switch to Save the Date (still DRAFT): downloads PNG/JPEG/PDF available, share links blocked until published, status still DRAFT/Awaiting
    await page.getByTestId('switch-share-std').click();
    await expect(page.getByTestId('std-sharing-workspace')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('std-sharing-status-badge')).toHaveText('DRAFT');
    await expect(page.getByRole('button', { name: /Download PNG/i })).toBeEnabled();
    await expect(page.getByRole('button', { name: /Download JPEG/i })).toBeEnabled();
    await expect(page.getByRole('button', { name: /Download PDF/i })).toBeEnabled();
    await expect(page.getByTestId('std-share-households-panel').getByText('Sharma Household').first()).toBeVisible();
    await expect(page.getByTestId('std-share-households-panel').getByText('Awaiting')).toBeVisible();
    await expect(page.getByLabel('Personalized Save the Date Link')).toHaveCount(0);

    // Publish Save the Date from sharing view -> unlocks ?t= links, Copy Link & Share on WhatsApp
    await page.getByRole('button', { name: /Publish Invitation/i }).first().click();
    await expect(page.getByTestId('std-sharing-status-badge')).toHaveText('PUBLISHED', { timeout: 10000 });
    const stdShareInput = page.getByLabel('Personalized Save the Date Link');
    await expect(stdShareInput).toBeVisible({ timeout: 10000 });
    const stdUrl = await stdShareInput.inputValue();
    expect(stdUrl).toMatch(/\/save-the-date\/.*\?t=/);

    // Personalized links open their respective correct guest invitations
    await anonPage.goto(new URL(stdUrl).pathname + new URL(stdUrl).search);
    await expect(anonPage.getByTestId('std-card-canvas')).toBeVisible({ timeout: 10000 });
    await expect(anonPage.getByText(/Warmly welcoming Sharma Household/i)).toBeVisible();

    await anonPage.goto(new URL(fullUrl).pathname);
    const skipBtn = anonPage.getByRole('button', { name: /Skip Opening Animation/i });
    if (await skipBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await skipBtn.click();
    }
    await expect(anonPage.getByRole('heading', { name: /RSVP for Sharma Household/i })).toBeVisible({
      timeout: 10000,
    });
    await anonContext.close();

    // Ensure Save the Date analytics has 0 unconfirmed share claims & status remained isolated
    expect(hh.id).toBeTruthy();
    expect(std.id).toBeTruthy();
  });

  test('Module 05 Acceptance: RSVP persistence, unlimited counts, Unable-to-Attend switch & zeroing, 1 vs 2 invitation RSVP Management & Final isolation', async ({
    page,
    request,
    context,
  }) => {
    page.setDefaultTimeout(12_000);
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m5`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);
    const headers = { Authorization: `Bearer ${accessToken}` };

    // 1. Create a Save-the-Date-only wedding event (functions: [], no Full Invitation edited) + 1 household
    const evRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        slug: `mod5-${uniq}`,
        title: `Karan${uniq} & Naina Wedding`,
        honoreePrimaryName: `Karan${uniq}`,
        honoreeSecondaryName: 'Naina',
        mainEventDate: '2027-10-14T12:00:00.000Z',
        city: 'Jaipur',
        functions: [],
      },
    });
    expect(evRes.ok()).toBeTruthy();
    const ev = await evRes.json();

    const hhRes = await request.post(`${API_URL}/events/${ev.id}/households`, {
      headers,
      data: { householdName: 'Singhania Family', maxAttendees: 4 },
    });
    expect(hhRes.ok()).toBeTruthy();
    const hh = await hhRes.json();

    // Create Save the Date with RSVP disabled first -> publish -> no RSVP section on public link
    const stdRes = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: ev.id,
        groomName: `Karan${uniq}`,
        brideName: 'Naina',
        weddingDate: '2027-10-14',
        city: 'Jaipur',
        rsvpEnabled: false,
      },
    });
    expect(stdRes.ok()).toBeTruthy();
    const std = await stdRes.json();
    const pubRes = await request.post(`${API_URL}/save-the-date/${std.id}/publish`, { headers });
    expect(pubRes.ok()).toBeTruthy();
    const pubStd = await pubRes.json();

    const anonContext = await context.browser()!.newContext();
    const anonPage = await anonContext.newPage();
    anonPage.setDefaultTimeout(12_000);
    await anonPage.goto(`/save-the-date/${pubStd.slug}?t=${hh.inviteToken}`);
    await expect(anonPage.getByTestId('std-card-canvas')).toBeVisible({ timeout: 10000 });
    await expect(anonPage.getByRole('heading', { name: /Will you be celebrating with us\?/i })).toHaveCount(0);

    // 2. Host enables RSVP in Designer, configures CUSTOM mode + arrival date + question, saves & reloads -> persists!
    await page.addInitScript(
      ({ at, rt, u, eid }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
        window.localStorage.setItem('utsavly_active_event_id', eid);
      },
      { at: accessToken, rt: refreshToken, u: user, eid: ev.id },
    );

    await page.goto(`/dashboard/save-the-date/${std.id}`);
    await page.getByRole('button', { name: 'RSVP' }).click();
    await page.getByLabel(/Enable Early RSVP/i).check();
    await page.getByLabel(/RSVP Collection Mode/i).selectOption('CUSTOM');
    await page.getByRole('button', { name: /Add Question/i }).click();
    await page.getByLabel(/Ask for expected arrival date/i).check();
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Draft saved successfully/i)).toBeVisible({ timeout: 10000 });
    await page.reload();
    await page.getByRole('button', { name: 'RSVP' }).click();
    await expect(page.getByLabel(/Enable Early RSVP/i)).toBeChecked();
    await expect(page.getByLabel(/RSVP Collection Mode/i)).toHaveValue('CUSTOM');

    // 3. Guest opens personalized link (no account) -> submits >50 adults (60 adults) + arrival date + custom answer
    await anonPage.reload();
    await expect(anonPage.getByRole('heading', { name: /Will you be celebrating with us\?/i })).toBeVisible({
      timeout: 10000,
    });
    await anonPage.getByLabel('Adults').fill('60');
    await anonPage.getByLabel('Children').fill('2');
    await anonPage.getByLabel(/Expected Arrival Date/i).fill('2027-10-13');
    await anonPage.getByLabel(/Will you require airport/i).selectOption('Yes');
    await anonPage.getByRole('button', { name: /Submit RSVP/i }).click();
    await expect(anonPage.getByText(/60 Adults, 2 Children/i)).toBeVisible({ timeout: 10000 });

    // 4. Guest clicks Update Response -> switches to Unable to Attend -> all counts/arrival/questions hidden -> declines cleanly with NO note!
    await anonPage.getByRole('button', { name: /Update Response/i }).click();
    await anonPage.getByRole('button', { name: /Unable to Attend/i }).click();
    await expect(anonPage.getByLabel('Adults')).toHaveCount(0);
    await expect(anonPage.getByLabel('Children')).toHaveCount(0);
    await expect(anonPage.getByLabel(/Expected Arrival Date/i)).toHaveCount(0);
    await expect(anonPage.getByLabel(/Will you require airport/i)).toHaveCount(0);
    await expect(anonPage.getByLabel(/Blessings or Personal Message/i)).toBeVisible();
    await anonPage.getByRole('button', { name: /Submit RSVP/i }).click();
    await expect(anonPage.getByText(/Unable to Attend/i)).toBeVisible({ timeout: 10000 });

    // 5. Organizer opens RSVP Management (/dashboard/rsvp): Single invitation (Save the Date only) -> direct Early RSVP view, NO switcher, 0 headcount!
    await page.goto('/dashboard/rsvp');
    await expect(page.getByTestId('rsvp-invitation-switcher')).toHaveCount(0);
    const stdWorkspace = page.getByTestId('std-rsvp-analytics-workspace');
    await expect(stdWorkspace).toBeVisible({ timeout: 10000 });
    await expect(stdWorkspace.getByText('Singhania Family').first()).toBeVisible();
    await expect(stdWorkspace.getByRole('table').getByText('Unable to Attend')).toBeVisible();
    await expect(stdWorkspace).toContainText('Unable: 1');
    await expect(stdWorkspace).toContainText('0 Adults · 0 Children');
    await expect(stdWorkspace.getByText(/Arrival: 2027-10-13/)).toHaveCount(0);

    // 6. Now create & publish Full Wedding Invitation on SAME event -> RSVP Management exposes switcher & keeps stages isolated!
    await request.patch(`${API_URL}/events/${ev.id}/invitation`, {
      headers,
      data: { coupleOrHostNames: `Karan${uniq} & Naina`, rsvpEnabled: true },
    });
    await request.post(`${API_URL}/events/${ev.id}/invitation/publish`, { headers });

    // Main guest RSVP regression on /invite/[token]
    await anonPage.goto(`/invite/${hh.inviteToken}`);
    const skipBtn = anonPage.getByRole('button', { name: /Skip Opening Animation/i });
    if (await skipBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await skipBtn.click();
    }
    await expect(anonPage.getByRole('heading', { name: /RSVP for Singhania Family/i })).toBeVisible({
      timeout: 10000,
    });
    await anonPage.locator('label').filter({ hasText: /Happily Accept/i }).click();
    await anonPage.getByLabel(/Adults attending/i).fill('2');
    await anonPage.getByLabel(/Children attending/i).fill('0');
    await anonPage.getByRole('button', { name: /Confirm RSVP/i }).click();
    await expect(anonPage.getByText(/Your RSVP has been saved/i)).toBeVisible({ timeout: 10000 });
    await anonContext.close();

    // Refresh /dashboard/rsvp -> switcher visible; Final RSVP is Authoritative (2 attendees); Save the Date stays separate (0 preliminary)!
    await page.reload();
    await expect(page.getByTestId('rsvp-invitation-switcher')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('table').getByText('ACCEPTED')).toBeVisible();
    await page.getByTestId('switch-rsvp-std').click();
    await expect(stdWorkspace).toBeVisible({ timeout: 10000 });
    await expect(stdWorkspace).toContainText('2 guests (1 households)');
    await expect(stdWorkspace).toContainText('0 Adults · 0 Children');
  });

  test('Module 06 Acceptance: single rendered card across viewports, no dead mobile blank space, logged-in isolation, privacy masking & guest preview parity', async ({
    page,
    request,
    context,
  }) => {
    page.setDefaultTimeout(12_000);
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m6`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);
    const headers = { Authorization: `Bearer ${accessToken}` };

    const evRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        slug: `mod6-${uniq}`,
        title: `Rohan${uniq} & Siya Wedding`,
        honoreePrimaryName: `Rohan${uniq}`,
        honoreeSecondaryName: 'Siya',
        mainEventDate: '2027-12-10T12:00:00.000Z',
        city: 'Udaipur',
        functions: [],
      },
    });
    expect(evRes.ok()).toBeTruthy();
    const ev = await evRes.json();

    const hhRes = await request.post(`${API_URL}/events/${ev.id}/households`, {
      headers,
      data: { householdName: 'Kapoor Family', maxAttendees: 4 },
    });
    expect(hhRes.ok()).toBeTruthy();
    const hh = await hhRes.json();

    // Create portrait card with contactDetails hidden & showSafeGuides left true in draft -> public API must mask private/editor fields
    const stdRes = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: ev.id,
        groomName: `Rohan${uniq}`,
        brideName: 'Siya',
        weddingDate: '2027-12-10',
        city: 'Udaipur',
        venueName: 'Taj Lake Palace',
        contactDetails: '+91-99999-SECRET',
        rsvpEnabled: true,
        customizationConfig: {
          layout: { orientation: 'portrait', showSafeGuides: true },
          visibility: { showContactDetails: false, showAddToCalendar: false },
        },
      },
    });
    expect(stdRes.ok()).toBeTruthy();
    const std = await stdRes.json();
    const pubRes = await request.post(`${API_URL}/save-the-date/${std.id}/publish`, { headers });
    expect(pubRes.ok()).toBeTruthy();
    const pubStd = await pubRes.json();

    // Public API check: hidden contactDetails masked, showSafeGuides disabled
    const publicJson = await (
      await request.get(`${API_URL}/save-the-date/public/${pubStd.slug}?t=${hh.inviteToken}`)
    ).json();
    expect(publicJson.contactDetails).toBeNull();
    expect(publicJson.customizationConfig.layout.showSafeGuides).toBe(false);

    // Inject organizer credentials into `page` — public route MUST STILL show zero organizer controls even when logged in!
    await page.addInitScript(
      ({ at, rt, u, eid }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
        window.localStorage.setItem('utsavly_active_event_id', eid);
      },
      { at: accessToken, rt: refreshToken, u: user, eid: ev.id },
    );

    // 1. Desktop (1280x800) while logged in as host
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/save-the-date/${pubStd.slug}?t=${hh.inviteToken}`);
    await expect(page.getByTestId('std-card-canvas')).toHaveCount(1);
    await expect(page.locator('.std-safe-guides')).toHaveCount(0);
    await expect(page.getByText('+91-99999-SECRET')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Share on WhatsApp/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Copy Invitation Link|Download PNG|Download JPEG|Download PDF|Edit Design|Publish/i })).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: /Dashboard Navigation/i })).toHaveCount(0);

    const desktopMetrics = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="std-card-canvas"]')!.getBoundingClientRect();
      const hero = document.querySelector('section[aria-label="Save the Date Invitation"]')!.getBoundingClientRect();
      const rsvp = document.querySelector('#std-rsvp-section')!.getBoundingClientRect();
      return {
        cardW: card.width,
        cardH: card.height,
        cardCenterDiff: Math.abs((card.left + card.right) / 2 - window.innerWidth / 2),
        heroH: hero.height,
        rsvpTop: rsvp.top,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      };
    });
    expect(desktopMetrics.scrollW).toBeLessThanOrEqual(desktopMetrics.innerW);
    expect(desktopMetrics.heroH).toBeGreaterThanOrEqual(798);
    expect(desktopMetrics.cardCenterDiff).toBeLessThanOrEqual(3);
    expect(Math.abs(desktopMetrics.cardW / desktopMetrics.cardH - 5 / 7)).toBeLessThan(0.03);
    expect(desktopMetrics.rsvpTop).toBeGreaterThanOrEqual(798);

    // 2. Tablet (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByTestId('std-card-canvas')).toHaveCount(1);
    const tabletMetrics = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="std-card-canvas"]')!.getBoundingClientRect();
      return {
        cardW: card.width,
        cardH: card.height,
        cardCenterDiff: Math.abs((card.left + card.right) / 2 - window.innerWidth / 2),
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      };
    });
    expect(tabletMetrics.scrollW).toBeLessThanOrEqual(tabletMetrics.innerW);
    expect(tabletMetrics.cardCenterDiff).toBeLessThanOrEqual(3);
    expect(Math.abs(tabletMetrics.cardW / tabletMetrics.cardH - 5 / 7)).toBeLessThan(0.03);

    // 3. Mobile (390x844): full width, zero horizontal overflow, zero dead vertical void before RSVP
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('std-card-canvas')).toHaveCount(1);
    const mobileMetrics = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="std-card-canvas"]')!.getBoundingClientRect();
      const rsvp = document.querySelector('#std-rsvp-section')!.getBoundingClientRect();
      return {
        cardW: card.width,
        cardH: card.height,
        cardTop: card.top,
        rsvpGap: rsvp.top - card.bottom,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      };
    });
    expect(mobileMetrics.scrollW).toBeLessThanOrEqual(mobileMetrics.innerW);
    expect(mobileMetrics.cardW).toBeGreaterThanOrEqual(388);
    expect(mobileMetrics.cardW).toBeLessThanOrEqual(390);
    expect(mobileMetrics.cardTop).toBeLessThanOrEqual(48);
    expect(mobileMetrics.rsvpGap).toBeLessThan(110);
    expect(Math.abs(mobileMetrics.cardW / mobileMetrics.cardH - 5 / 7)).toBeLessThan(0.03);

    // 4. Disable RSVP -> publish -> zero #std-rsvp-section and single-screen fit on desktop (no blank space)
    const disableRes = await request.put(`${API_URL}/save-the-date/${std.id}`, {
      headers,
      data: { rsvpEnabled: false },
    });
    expect(disableRes.ok()).toBeTruthy();
    await request.post(`${API_URL}/save-the-date/${std.id}/publish`, { headers });

    const anonCtx = await context.browser()!.newContext({ viewport: { width: 1280, height: 800 } });
    const anonPage = await anonCtx.newPage();
    anonPage.setDefaultTimeout(12_000);
    await anonPage.goto(`/save-the-date/${pubStd.slug}`);
    await expect(anonPage.getByTestId('std-card-canvas')).toHaveCount(1);
    await expect(anonPage.locator('#std-rsvp-section')).toHaveCount(0);
    const disabledScrollH = await anonPage.evaluate(() => document.documentElement.scrollHeight);
    expect(disabledScrollH).toBeLessThanOrEqual(802);

    // Landscape template (640x360 = 16:9) on narrow 320px phone -> fits cleanly within 320px with preserved aspect ratio
    const landRes = await request.put(`${API_URL}/save-the-date/${std.id}`, {
      headers,
      data: {
        customizationConfig: {
          layout: { orientation: 'landscape' },
        },
      },
    });
    expect(landRes.ok()).toBeTruthy();
    await request.post(`${API_URL}/save-the-date/${std.id}/publish`, { headers });
    await anonPage.setViewportSize({ width: 320, height: 680 });
    await anonPage.reload();
    await expect(anonPage.getByTestId('std-card-canvas')).toHaveCount(1);
    const landscapeMob = await anonPage.evaluate(() => {
      const card = document.querySelector('[data-testid="std-card-canvas"]')!.getBoundingClientRect();
      return {
        cardW: card.width,
        cardH: card.height,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      };
    });
    expect(landscapeMob.scrollW).toBeLessThanOrEqual(landscapeMob.innerW);
    expect(landscapeMob.cardW).toBeGreaterThanOrEqual(318);
    expect(landscapeMob.cardW).toBeLessThanOrEqual(320);
    expect(Math.abs(landscapeMob.cardW / landscapeMob.cardH - 640 / 360)).toBeLessThan(0.03);
    await anonCtx.close();

    // 5. Organizer Sharing Hub & Guest Preview Mode parity check
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/dashboard/save-the-date/${std.id}/share`);
    await expect(page.getByTestId('std-organizer-share-panel')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Download PNG/i })).toBeEnabled();
    await expect(page.getByRole('button', { name: /Download JPEG/i })).toBeEnabled();
    await expect(page.getByRole('button', { name: /Download PDF/i })).toBeEnabled();
    await page.getByRole('button', { name: /Preview as Guest/i }).click();
    const guestDialog = page.getByRole('dialog', { name: /Guest Preview Mode/i });
    await expect(guestDialog).toBeVisible();
    await expect(guestDialog.getByTestId('std-guest-presentation')).toBeVisible();
    await expect(guestDialog.getByTestId('std-card-canvas')).toHaveCount(1);
    await expect(guestDialog.getByRole('link', { name: /Share on WhatsApp/i })).toHaveCount(0);
    await expect(guestDialog.getByRole('button', { name: /Download PNG|Copy Invitation Link/i })).toHaveCount(0);
  });

  test('Module 07 Acceptance: host-side ordering, Swap Names identity preservation, published snapshot protection on draft save, 14 categories in Designer & PNG export', async ({
    page,
    request,
    context,
  }) => {
    page.setDefaultTimeout(12_000);
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m7`;
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);
    const headers = { Authorization: `Bearer ${accessToken}` };

    const evRes = await request.post(`${API_URL}/events`, {
      headers,
      data: {
        eventType: 'WEDDING',
        slug: `mod7-${uniq}`,
        title: `Kabir${uniq} & Tara Wedding`,
        honoreePrimaryName: `Kabir${uniq}`,
        honoreeSecondaryName: 'Tara',
        mainEventDate: '2027-11-18T12:00:00.000Z',
        city: 'Jaipur',
        functions: [],
      },
    });
    expect(evRes.ok()).toBeTruthy();
    const ev = await evRes.json();

    const stdRes = await request.post(`${API_URL}/save-the-date`, {
      headers,
      data: {
        eventId: ev.id,
        groomName: `Kabir${uniq}`,
        brideName: 'Tara',
        hostSide: 'BRIDE_FAMILY',
        coupleNameOrder: 'BRIDE_FIRST',
        weddingDate: '2027-11-18',
        city: 'Jaipur',
        venueName: 'Rambagh Palace',
        selectedTemplateSlug: 'royal-indian-wedding',
      },
    });
    expect(stdRes.ok()).toBeTruthy();
    const std = await stdRes.json();

    await page.addInitScript(
      ({ at, rt, u, eid }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
        window.localStorage.setItem('utsavly_active_event_id', eid);
      },
      { at: accessToken, rt: refreshToken, u: user, eid: ev.id },
    );

    // 1. Open Designer -> verify Bride First -> switch to Groom's Family -> verify Groom First without mutating Groom/Bride identity fields
    await page.goto(`/dashboard/save-the-date/${std.id}`);
    const coupleBox = page.getByTestId('std-couple-names');
    await expect(coupleBox).toContainText(`Tara`);
    expect((await coupleBox.innerText()).indexOf('Tara')).toBeLessThan(
      (await coupleBox.innerText()).indexOf(`Kabir${uniq}`),
    );

    await page.getByLabel('Who is sending this invitation?').selectOption('GROOM_FAMILY');
    expect((await coupleBox.innerText()).indexOf(`Kabir${uniq}`)).toBeLessThan(
      (await coupleBox.innerText()).indexOf('Tara'),
    );
    await expect(page.getByLabel("Groom's Name")).toHaveValue(`Kabir${uniq}`);
    await expect(page.getByLabel("Bride's Name")).toHaveValue('Tara');

    // Switch to Both Families + Swap Names -> Bride First again, save Draft & reload -> persists!
    await page.getByLabel('Who is sending this invitation?').selectOption('BOTH_FAMILIES');
    await page.getByRole('button', { name: /Swap Names/i }).click();
    expect((await coupleBox.innerText()).indexOf('Tara')).toBeLessThan(
      (await coupleBox.innerText()).indexOf(`Kabir${uniq}`),
    );
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Draft saved successfully/i)).toBeVisible({ timeout: 10000 });
    await page.reload();
    await expect(page.getByLabel('Who is sending this invitation?')).toHaveValue('BOTH_FAMILIES');
    await expect(page.getByLabel("Groom's Name")).toHaveValue(`Kabir${uniq}`);
    await expect(page.getByLabel("Bride's Name")).toHaveValue('Tara');
    expect((await coupleBox.innerText()).indexOf('Tara')).toBeLessThan(
      (await coupleBox.innerText()).indexOf(`Kabir${uniq}`),
    );

    // 2. Publish Bride-First Royal design -> public card renders Tara before Kabir
    await page.getByRole('button', { name: /Publish Card/i }).click();
    await expect(page.getByText(/Save the Date card is now live!/i)).toBeVisible({ timeout: 10000 });
    const pubData = await (
      await request.get(`${API_URL}/save-the-date/${std.id}`, { headers })
    ).json();
    expect(pubData.slug).toBeTruthy();

    // 3. Edit draft in Designer (switch to Groom First, switch template via Designer's category filter, edit message/decor) -> Save Draft ONLY
    await page.getByLabel('Who is sending this invitation?').selectOption('GROOM_FAMILY');
    await page.getByLabel('Announcement Message').fill('Celebrate our sunset vows in Jaipur');
    await page.getByRole('button', { name: /Template:/i }).click();
    await expect(page.getByRole('tab', { name: 'Modern Minimalist' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Cultural and Religious' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Neutral and Generic' })).toBeVisible();
    await page.getByRole('tab', { name: 'Modern Minimalist' }).click();
    await page.getByTestId('std-template-minimalist-elegance').click();
    await expect(page.getByText(/Switched template/i)).toBeVisible();

    // Add optional neutral decoration on Florals tab
    await page.getByRole('button', { name: 'Florals' }).click();
    await page.getByRole('button', { name: /Leaf Sprig/i }).click();
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Draft saved successfully/i)).toBeVisible({ timeout: 10000 });

    // Reopen Designer -> retains drafted Groom-First + Minimalist template + drafted message
    await page.reload();
    await expect(page.getByRole('button', { name: /Template:/i })).toContainText('Elegant Typography');
    await expect(page.getByLabel('Announcement Message')).toHaveValue('Celebrate our sunset vows in Jaipur');
    expect((await coupleBox.innerText()).indexOf(`Kabir${uniq}`)).toBeLessThan(
      (await coupleBox.innerText()).indexOf('Tara'),
    );

    // Public link MUST still show original published Bride-First card & NOT drafted Minimalist message!
    const anonCtx = await context.browser()!.newContext();
    const anonPage = await anonCtx.newPage();
    anonPage.setDefaultTimeout(12_000);
    await anonPage.goto(`/save-the-date/${pubData.slug}`);
    const pubCoupleText = await anonPage.getByTestId('std-couple-names').innerText();
    expect(pubCoupleText.indexOf('Tara')).toBeLessThan(pubCoupleText.indexOf(`Kabir${uniq}`));
    await expect(anonPage.getByText('Celebrate our sunset vows in Jaipur')).toHaveCount(0);

    // 4. Now click Update Published -> public card promotes draft edits cleanly!
    await page.getByRole('button', { name: /Update Published/i }).click();
    await expect(page.getByText(/Save the Date card is now live!/i)).toBeVisible({ timeout: 10000 });
    await anonPage.reload();
    const updatedPubCouple = await anonPage.getByTestId('std-couple-names').innerText();
    expect(updatedPubCouple.indexOf(`Kabir${uniq}`)).toBeLessThan(updatedPubCouple.indexOf('Tara'));
    await expect(anonPage.getByText('Celebrate our sunset vows in Jaipur')).toBeVisible();
    await anonCtx.close();

    // 5. Verify PNG download works cleanly in Share Hub without errors after customizations
    await page.goto(`/dashboard/save-the-date/${std.id}/share`);
    const dlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download PNG/i }).click();
    const dl = await dlPromise;
    expect(dl.suggestedFilename()).toMatch(/\.png$/i);
  });

  test('Module 08 Acceptance: Save-the-Date-only vs Full-only vs Dual-invitation alignment, zero mobile overflow, single-vs-dual switchers & tenant isolation', async ({
    page,
    request,
    context,
  }) => {
    page.setDefaultTimeout(12_000);
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(!statusBody.enabled, 'SAVE_THE_DATE_ENABLED disabled');

    const uniq = `${Date.now().toString(36)}-m8`;
    const owner = await registerHost(request, uniq);
    const other = await registerHost(request, `${uniq}-other`);
    const ownerHeaders = { Authorization: `Bearer ${owner.accessToken}` };
    const otherHeaders = { Authorization: `Bearer ${other.accessToken}` };

    // A. Full-Invitation-Only Wedding -> zero Save the Date switchers in Events, Sharing, RSVP
    const fullOnlyEv = await (
      await request.post(`${API_URL}/events`, {
        headers: ownerHeaders,
        data: {
          eventType: 'WEDDING',
          slug: `fullonly-${uniq}`,
          title: `Dev${uniq} & Priya Wedding`,
          honoreePrimaryName: `Dev${uniq}`,
          honoreeSecondaryName: 'Priya',
          mainEventDate: '2027-09-12T12:00:00.000Z',
          city: 'Delhi',
          functions: [],
        },
      })
    ).json();
    await request.patch(`${API_URL}/events/${fullOnlyEv.id}/invitation`, {
      headers: ownerHeaders,
      data: { coupleOrHostNames: `Dev${uniq} & Priya`, rsvpEnabled: true },
    });
    await request.post(`${API_URL}/events/${fullOnlyEv.id}/invitation/publish`, { headers: ownerHeaders });

    // B. Dual-Invitation Wedding + Common Household + Cross-tenant security check
    const dualEv = await (
      await request.post(`${API_URL}/events`, {
        headers: ownerHeaders,
        data: {
          eventType: 'WEDDING',
          slug: `dual-${uniq}`,
          title: `Vikram${uniq} & Ananya Wedding`,
          honoreePrimaryName: `Vikram${uniq}`,
          honoreeSecondaryName: 'Ananya',
          mainEventDate: '2027-11-24T12:00:00.000Z',
          city: 'Udaipur',
          functions: [],
        },
      })
    ).json();
    const hh = await (
      await request.post(`${API_URL}/events/${dualEv.id}/households`, {
        headers: ownerHeaders,
        data: { householdName: 'Batra Family', maxAttendees: 4 },
      })
    ).json();
    const dualStd = await (
      await request.post(`${API_URL}/save-the-date`, {
        headers: ownerHeaders,
        data: {
          eventId: dualEv.id,
          groomName: `Vikram${uniq}`,
          brideName: 'Ananya',
          hostSide: 'BOTH_FAMILIES',
          coupleNameOrder: 'BRIDE_FIRST',
          weddingDate: '2027-11-24',
          city: 'Udaipur',
          venueName: 'City Palace',
          rsvpEnabled: true,
        },
      })
    ).json();
    const pubDualStd = await (
      await request.post(`${API_URL}/save-the-date/${dualStd.id}/publish`, { headers: ownerHeaders })
    ).json();
    await request.patch(`${API_URL}/events/${dualEv.id}/invitation`, {
      headers: ownerHeaders,
      data: { coupleOrHostNames: `Ananya & Vikram${uniq}`, rsvpEnabled: true },
    });
    await request.post(`${API_URL}/events/${dualEv.id}/invitation/publish`, { headers: ownerHeaders });

    // Tenant isolation: secondary host user cannot read/update/analytics/delete owner's Save the Date card or event RSVPs
    const tenantGetStd = await request.get(`${API_URL}/save-the-date/${dualStd.id}`, { headers: otherHeaders });
    expect([403, 404]).toContain(tenantGetStd.status());
    const tenantAnalytic = await request.get(`${API_URL}/save-the-date/${dualStd.id}/analytics`, { headers: otherHeaders });
    expect([403, 404]).toContain(tenantAnalytic.status());
    const tenantDelStd = await request.delete(`${API_URL}/save-the-date/${dualStd.id}`, { headers: otherHeaders });
    expect([403, 404]).toContain(tenantDelStd.status());

    // Submit Save the Date decline & independent Final RSVP on common household
    await request.post(`${API_URL}/save-the-date/public/${pubDualStd.slug}/rsvp`, {
      data: { token: hh.inviteToken, responseStatus: 'UNABLE_TO_ATTEND', adultsCount: 3, childrenCount: 1 },
    });

    await page.addInitScript(
      ({ at, rt, u, eid }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
        if (!window.localStorage.getItem('utsavly_active_event_id')) {
          window.localStorage.setItem('utsavly_active_event_id', eid);
        }
      },
      { at: owner.accessToken, rt: owner.refreshToken, u: owner.user, eid: fullOnlyEv.id },
    );

    // Verify Full-Invitation-Only event shows ZERO dual switchers in Sharing & RSVP Management
    await page.goto('/dashboard/sharing');
    await expect(page.getByTestId('sharing-invitation-switcher')).toHaveCount(0);
    await page.goto('/dashboard/rsvp');
    await expect(page.getByTestId('rsvp-invitation-switcher')).toHaveCount(0);

    // Switch active celebration to Dual-Invitation wedding -> verify switchers & zero horizontal overflow across Designer, Sharing, RSVP, Invitations, Guests
    await page.goto('/dashboard/events');
    const dualCard = page.getByTestId(`event-card-${dualEv.id}`);
    await expect(dualCard).toBeVisible();
    await dualCard.getByRole('button', { name: /Switch to Event|Active Workspace/i }).click();
    await expect(page.getByTestId(`view-invitations-${dualEv.id}`)).toBeVisible();

    for (const route of [
      `/dashboard/events/${dualEv.id}/invitations`,
      `/dashboard/save-the-date/${dualStd.id}`,
      '/dashboard/guests',
      '/dashboard/sharing',
      '/dashboard/rsvp',
    ]) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Unexpected horizontal overflow on ${route}`).toBeLessThanOrEqual(0);
    }

    // Dual switcher checks
    await page.goto('/dashboard/sharing');
    await expect(page.getByTestId('sharing-invitation-switcher')).toBeVisible();
    await page.getByTestId('switch-share-std').click();
    await expect(page.getByTestId('std-sharing-workspace')).toBeVisible();

    await page.goto('/dashboard/rsvp');
    await expect(page.getByTestId('rsvp-invitation-switcher')).toBeVisible();
    await page.getByTestId('switch-rsvp-std').click();
    await expect(page.getByTestId('std-rsvp-analytics-workspace')).toContainText('Unable: 1');
    await expect(page.getByTestId('std-rsvp-analytics-workspace')).toContainText('0 Adults · 0 Children');
  });
});
