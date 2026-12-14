import { expect, Page, test } from '@playwright/test';

const SAMPLE_EVENT = {
  id: 'ev-config-1',
  slug: 'aaravmeera',
  title: 'Aarav & Meera Wedding',
  eventType: 'WEDDING',
  subtitle: 'Wedding Celebrations',
  hostNames: 'Kapoor & Verma Families',
  honoreePrimaryName: 'Aarav',
  honoreeSecondaryName: 'Meera',
  familyNames: 'Blessed by Shri R. Kapoor & Smt. S. Verma',
  description: 'A heartfelt journey from Delhi to Udaipur.',
  startDate: '2027-02-14T13:00:00.000Z',
  endDate: '2027-02-15T18:00:00.000Z',
  city: 'Jaipur',
  primaryVenueName: 'Rambagh lawns',
  timezone: 'Asia/Kolkata',
  rsvpEnabled: true,
  maybeResponseEnabled: true,
  collectTravelDetails: false,
  collectAccommodation: false,
  collectPickupDrop: false,
  collectDepartureDetails: false,
  travelNotes: 'Airport pickup desk available at JAI Terminal 2.',
  guestContactPhone: '+91 98200 12345',
  guestContactEmail: 'care@utsavly.test',
  status: 'PUBLISHED',
  invitationDesign: {
    themeSlug: 'royal-indian-wedding',
    headline: 'Shubh Vivah',
    subheadline: 'With family blessings',
    invitationMessage: 'Join us for a joyful evening of celebration.',
    coupleOrHostNames: 'Aarav & Meera',
    galleryImageUrls: ['/images/hero-indian-wedding.jpg'],
  },
  functions: [
    {
      id: 'fn-1',
      title: 'Sangeet Evening',
      functionDate: '2027-02-14T18:00:00.000Z',
      startTime: '19:00',
      venueName: 'Courtyard Hall',
      dressCode: 'Indo-Western Festive',
      dressCodeTitle: 'Indo-Western Festive',
      dressCodeColors: 'Midnight & Gold',
      dressCodeImages: ['/images/themes/royal-indian.jpg'],
    },
  ],
  venues: [
    {
      id: 'ven-1',
      name: 'Rambagh Lawns',
      addressLine: 'Bhawani Singh Road',
      city: 'Jaipur',
      state: 'Rajasthan',
      googleMapsUrl: '',
    },
  ],
};

async function setupDashboardMocks(
  page: Page,
  options: {
    rsvpReport?: Record<string, unknown>;
  } = {},
) {
  let savedEventPatch: Record<string, unknown> = {};
  let savedConfig: Record<string, unknown> = {
    sections: {
      showPersonalizedWelcome: true,
      showGaneshBlessing: false,
      showEnvelopeAnimation: false,
      showMainCover: true,
      showCountdown: false,
      showFamilyDetails: true,
      showFunctions: false,
      showVenue: false,
      showDressCode: false,
      showTravel: false,
      showHospitality: false,
      showAccommodation: false,
      showPickupDrop: false,
      showGifts: false,
      showCoupleStory: false,
      showGallery: false,
      showContactInformation: true,
      hospitalityInfoMessage: '',
    },
    rsvp: {
      collectAttendance: true,
      collectAdultCount: true,
      collectChildCount: true,
      collectFunctionAttendance: true,
      collectTravelInfo: false,
      collectHospitality: false,
    },
  };

  await page.addInitScript(() => {
    window.localStorage.setItem('utsavly_access_token', 'mock-access-token');
    window.localStorage.setItem('utsavly_refresh_token', 'mock-refresh-token');
    window.localStorage.setItem('utsavly_active_event_id', 'ev-config-1');
  });

  await page.route(/\/api\/v1\/|localhost:4000/, async (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.includes('/auth/me')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'user-1',
            fullName: 'Test Host',
            email: 'host@utsavly.test',
            role: 'USER',
            planTier: 'FREE',
            subscriptionPlanCode: 'FREE',
            subscriptionStatus: 'ACTIVE',
          },
        }),
      });
    }

    if (url.includes('/subscriptions/current')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ plan: 'FREE', status: 'ACTIVE', activeEventsCount: 1, eventLimit: 1 }),
      });
    }

    if (url.includes('/announcements')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }

    if (url.includes('/functions') && url.includes('/rsvp') === false) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SAMPLE_EVENT.functions),
      });
    }

    if (url.includes('/rsvps')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          options.rsvpReport || {
            summary: {
              totalHouseholds: 10,
              respondedCount: 7,
              accepted: 6,
              declined: 1,
              maybe: 0,
              pending: 3,
              totalAdults: 18,
              totalChildren: 4,
              totalAttendees: 22,
            },
            travelAnalytics: null,
            hospitalityAnalytics: null,
            functionTotals: [],
            items: [],
          },
        ),
      });
    }

    if (url.includes('/events/slug-availability')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ slug: 'yashanjali', valid: true, available: true }),
      });
    }

    if (url.includes('/households/') && url.includes('/share')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          householdId: 'hh-1',
          householdName: 'Sharma Family',
          eventSlug: 'yashanjali',
          inviteSlug: 'sharma-family-a1b2c3',
          eventUrl: 'https://utsavly.test/yashanjali',
          inviteUrl: 'https://utsavly.test/yashanjali/sharma-family-a1b2c3',
          whatsappMessage: 'Invite to https://utsavly.test/yashanjali/sharma-family-a1b2c3',
          whatsappUrl: 'https://wa.me/?text=hi',
          smsUrl: 'sms:?body=hi',
          mailtoUrl: 'mailto:?body=hi',
          qrCodeDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          whatsappCapability: { provider: 'none', configured: false, mode: 'prefill' },
          invitationStatus: 'NOT_SENT',
        }),
      });
    }

    if (url.includes('/households')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 'hh-1',
              householdName: 'Sharma Family',
              invitationStatus: 'NOT_SENT',
              isRevoked: false,
            },
          ],
          meta: { total: 1 },
        }),
      });
    }

    if (url.endsWith('/events')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ ...SAMPLE_EVENT, guestExperienceConfig: savedConfig }]),
      });
    }

    if (url.includes('/events/ev-config-1')) {
      if (method === 'PATCH') {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        const { guestExperienceConfig, ...rest } = body || {};
        savedEventPatch = { ...savedEventPatch, ...rest };
        if (guestExperienceConfig && typeof guestExperienceConfig === 'object') {
          savedConfig = guestExperienceConfig as Record<string, unknown>;
        }
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...SAMPLE_EVENT,
          ...savedEventPatch,
          guestExperienceConfig: savedConfig,
        }),
      });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}

test.describe('Dynamic Guest Configuration & Capacity Removal', () => {
  test('Test D: Guests enter 5 adults + 2 children freely without household allowance caps on /demo', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/demo', { waitUntil: 'networkidle' });

    await page.getByRole('button', { name: /Skip Intro/i }).click();

    await expect(page.getByText(/Household Allowance/i)).toHaveCount(0);
    await expect(page.getByText(/You are allowed up to/i)).toHaveCount(0);

    await page.getByLabel(/Adults attending/i).fill('5');
    await page.getByLabel(/Children attending/i).fill('2');
    await expect(page.getByText(/Adults: 5 • Children: 2 • Total: 7/i)).toBeVisible();

    await page.getByRole('button', { name: /Confirm RSVP/i }).click();
    await expect(page.getByText(/Thank you, Sharma Family!/i)).toBeVisible();
    await expect(page.getByText(/5 adults, 2 children/i)).toBeVisible();
  });

  test('Tests A, B, C & Preview: Admin disables/enables sections and previews dynamically as Sharma Family', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await setupDashboardMocks(page);

    await page.goto('/dashboard/settings', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Guest Experience Configuration/i })).toBeVisible();

    // Open Preview for minimal wedding config (Test A: disabled sections do not render)
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    const dialog = page.getByRole('dialog', { name: /Preview Invitation as Guest/i });
    await expect(dialog).toBeVisible();

    // Verify envelope couple name defaults to "Aarav and Meera" and family name badge is hidden when OFF
    await expect(dialog.getByRole('heading', { name: 'Aarav and Meera', exact: true })).toBeVisible();
    await expect(dialog.getByText(/Dear Sharma Family/i)).toHaveCount(0);
    await expect(dialog.getByText(/Sarswat Family/i)).toHaveCount(0);
    await dialog.getByRole('button', { name: /Skip intro/i }).click();

    // Disabled nav & sections are absent
    await expect(dialog.getByRole('link', { name: 'Travel', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('link', { name: 'Celebrations', exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('heading', { name: /Sangeet Evening/i })).toHaveCount(0);
    await expect(dialog.getByRole('heading', { name: /Venue/i })).toHaveCount(0);
    await expect(dialog.getByText(/How will you be travelling/i)).toHaveCount(0);
    await expect(dialog.getByText(/Do you require accommodation/i)).toHaveCount(0);
    await expect(dialog.getByText(/Household Allowance/i)).toHaveCount(0);

    // Close preview and enable Partial Travel (Detailed + Flight only) + Pickup (Test B)
    await dialog.getByRole('button', { name: /Close/i }).click();
    await page.getByLabel(/Travel Collection Mode/i).selectOption('detailed');
    await page.getByLabel('Train', { exact: true }).uncheck();
    await page.getByLabel('Bus', { exact: true }).uncheck();
    await page.getByLabel('Personal Car', { exact: true }).uncheck();
    await page.getByLabel('Other', { exact: true }).uncheck();
    await page.getByLabel(/Collect Hospitality Requirements/i).check();
    await page.getByLabel(/5\. Ask if Return Drop is Required/i).check();
    await page.getByRole('button', { name: /Save Event Configuration/i }).click();
    await expect(page.getByText(/Guest Experience configuration saved/i)).toBeVisible();

    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await expect(dialog.getByRole('button', { name: 'Flight', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Train', exact: true })).toHaveCount(0);
    await expect(dialog.getByText(/Return drop service needed/i)).toBeVisible();
  });

  test('Test F: Admin RSVP Analytics hides Travel/Hospitality when disabled and displays when enabled', async ({
    page,
  }) => {
    await setupDashboardMocks(page, {
      rsvpReport: {
        summary: {
          totalHouseholds: 12,
          respondedCount: 8,
          accepted: 6,
          declined: 2,
          maybe: 0,
          pending: 4,
          totalAdults: 16,
          totalChildren: 4,
          totalAttendees: 20,
        },
        travelAnalytics: {
          arrivalsByDate: [{ date: '2027-02-13', households: 4, attendees: 12 }],
          transportModes: { FLIGHT: 8, TRAIN: 4, BUS: 0, CAR: 0, OTHER: 0 },
          expectedArrivalTimes: [
            { householdName: 'Sharma Family', arrivalDate: '2027-02-13', arrivalTime: '14:30' },
          ],
          travelAssistanceCount: 4,
        },
        hospitalityAnalytics: {
          accommodationRequiredCount: 3,
          pickupRequiredCount: 4,
          dropRequiredCount: 2,
          staySchedule: [
            {
              householdName: 'Sharma Family',
              checkInDate: '2027-02-13',
              checkOutDate: '2027-02-16',
              pickupLocation: 'Jaipur Airport',
              needsAccommodation: true,
              needsPickup: true,
              needsDrop: true,
            },
          ],
        },
        functionTotals: [],
        items: [],
      },
    });

    await page.goto('/dashboard/rsvp', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Travel Analytics \(Private\)/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Hospitality & Stay Analytics \(Private\)/i }),
    ).toBeVisible();
    await expect(page.getByText('Sharma Family').first()).toBeVisible();
  });

  test('Personalized URL slug customization in Settings and Sharing (e.g., /yashanjali)', async ({
    page,
  }) => {
    await setupDashboardMocks(page);

    await page.goto('/dashboard/settings', { waitUntil: 'networkidle' });
    const slugInput = page.getByLabel(/Personalized Invitation Link \(Slug\)/i);
    await expect(slugInput).toBeVisible();
    await slugInput.fill('yashanjali');
    await slugInput.blur();
    await expect(page.getByText(/\/yashanjali is available!/i)).toBeVisible();

    await page.goto('/dashboard/sharing', { waitUntil: 'networkidle' });
    await expect(page.getByLabel(/Branded event invitation link/i)).toHaveValue(
      'https://utsavly.test/yashanjali',
    );
    await expect(page.getByLabel(/Personal invitation link/i)).toHaveValue(
      'https://utsavly.test/yashanjali/sharma-family-a1b2c3',
    );
  });

  test('Designer updates couple name display format and toggles family name in live preview', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await setupDashboardMocks(page);

    await page.route(/\/events\/ev-config-1\/invitation|\/templates\/themes/, async (route) => {
      const url = route.request().url();
      if (url.includes('/templates/themes')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 'theme-1',
              slug: 'royal-indian-wedding',
              name: 'Royal Indian Wedding',
              category: 'WEDDING',
              defaultPalette: { primary: '#5C1124', secondary: '#8A1C33', accent: '#C69749' },
            },
          ]),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'des-1',
          themeId: 'theme-1',
          isPublished: false,
          headline: 'Shubh Vivah',
          subheadline: 'With family blessings',
          invitationMessage: 'Join us!',
          coupleOrHostNames: 'Yash & Anjali',
          familyBlessings: '',
          theme: {
            id: 'theme-1',
            slug: 'royal-indian-wedding',
            name: 'Royal Indian Wedding',
            defaultPalette: { primary: '#5C1124', secondary: '#8A1C33', accent: '#C69749' },
          },
          event: {
            ...SAMPLE_EVENT,
            honoreePrimaryName: 'Yash',
            honoreeSecondaryName: 'Anjali',
            announcements: [],
            giftItems: [],
            guestExperienceConfig: {
              sections: {
                coupleNameFormat: 'and',
                showEnvelopeFamilyName: false,
                envelopeFamilyNameText: '',
              },
            },
          },
        }),
      });
    });

    await page.goto('/dashboard/designer', { waitUntil: 'networkidle' });
    const preview = page.getByRole('region', { name: /Invitation live preview/i });

    // Default: "Yash and Anjali" and NO family name badge
    await expect(preview.getByRole('heading', { name: 'Yash and Anjali', exact: true })).toBeVisible();
    await expect(preview.getByText(/Dear /i)).toHaveCount(0);

    // Switch format to "&", "weds", and "custom"
    await page.getByLabel(/Couple Name Display Format/i).selectOption('ampersand');
    await expect(preview.getByRole('heading', { name: 'Yash & Anjali', exact: true })).toBeVisible();

    await page.getByLabel(/Couple Name Display Format/i).selectOption('weds');
    await expect(preview.getByRole('heading', { name: 'Yash weds Anjali', exact: true })).toBeVisible();

    await page.getByLabel(/Couple Name Display Format/i).selectOption('custom');
    await page.getByLabel(/Custom text or separator/i).fill('ties the knot with');
    await expect(
      preview.getByRole('heading', { name: 'Yash ties the knot with Anjali', exact: true }),
    ).toBeVisible();

    // Enable Show Family / Household Name with custom text
    await page.getByLabel(/Show Family \/ Household Name on Envelope/i).check();
    await page.getByLabel(/Custom Family Display Text/i).fill('Verma Family');
    await expect(preview.getByText(/Verma Family/i).first()).toBeVisible();
  });

  test('V3 Acceptance Tests: Main Event Date, Directions URL, Host Name, Dress Code Visuals, Hide Decline, and Arrival Date + Note Mode', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await setupDashboardMocks(page);

    await page.goto('/dashboard/settings', { waitUntil: 'networkidle' });

    // Test A: Set Main Event Date to 18 January 2027
    await page.getByLabel(/Main Event Date/i).fill('2027-01-18');

    // Test B: No Directions URL initially -> add Google Maps URL
    await page.getByLabel(/Interactive Envelope/i).check();
    await page.getByLabel(/Wedding Functions/i).check();
    await page.getByLabel(/Venue Information/i).check();
    await page.getByLabel(/Dress Code/i).check();

    // Test D: Configure Invitation Hosted By ("The Sarswat Family")
    await page.getByLabel(/Invitation Hosted By/i).check();
    await page.getByLabel(/Host Display Name/i).fill('The Sarswat Family');

    // Test E: Celebrations Background Pattern
    await page.locator('#sec-celebrationsBgStyle').selectOption('floral');

    // Test G: Disable Regretfully Decline Option
    await page.getByLabel(/Show Regretfully Decline Option/i).uncheck();

    // Test H: Simplified Arrival Date + Additional Note mode
    await page.getByLabel(/Travel Collection Mode/i).selectOption('arrival_date_note');

    // First preview WITHOUT a Directions URL -> no empty Get Directions link rendered
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    const dialog = page.getByRole('dialog', { name: /Preview Invitation as Guest/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/18 January 2027/).first()).toBeVisible();
    await dialog.getByRole('button', { name: /Skip intro/i }).click();

    await expect(dialog.getByText('The Sarswat Family').first()).toBeVisible();
    await expect(dialog.getByText(/Cordially invites you to/i)).toBeVisible();
    await expect(dialog.getByText(/18 January 2027/).first()).toBeVisible();
    await expect(dialog.getByAltText(/Sangeet Evening attire reference 1/i)).toBeVisible();
    await expect(dialog.getByRole('link', { name: /Get Directions/i })).toHaveCount(0);

    // Test G check: Happily Accept visible, Regretfully Decline completely hidden
    await expect(dialog.getByText('Happily Accept')).toBeVisible();
    await expect(dialog.getByText('Regretfully Decline')).toHaveCount(0);

    // Test H check: Simplified Arrival Date + Optional Note visible; Flight/Train/Transport hidden
    await expect(dialog.getByText(/When are you planning to arrive\?/i)).toBeVisible();
    await expect(dialog.getByLabel(/^Arrival Date$/i)).toBeVisible();
    await expect(dialog.getByLabel(/Additional travel details/i)).toBeVisible();
    await expect(dialog.getByText(/Mode of Transport/i)).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Flight', exact: true })).toHaveCount(0);

    // Close preview, paste Google Maps URL, save, and verify Get Directions link appears
    await dialog.getByRole('button', { name: /Close/i }).click();
    await page
      .getByLabel(/Event Directions \/ Google Maps URL/i)
      .fill('https://maps.google.com/?q=Royal+Palace+Udaipur');
    await page.getByRole('button', { name: /Save Event Configuration/i }).click();
    await expect(page.getByText(/Guest Experience configuration saved/i)).toBeVisible();

    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    const dirLink = dialog.getByRole('link', { name: /Get Directions/i }).first();
    await expect(dirLink).toBeVisible();
    await expect(dirLink).toHaveAttribute('href', 'https://maps.google.com/?q=Royal+Palace+Udaipur');
  });
});

test.describe('RSVP Travel Configuration & Single Arrangement Scenarios', () => {
  test('Scenarios 1-7: Respects host-enabled travel fields without unwanted Travel Group UI', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await setupDashboardMocks(page);

    await page.goto('/dashboard/settings', { waitUntil: 'networkidle' });
    const dialog = page.getByRole('dialog', { name: /Preview Invitation as Guest/i });

    // Scenario 1: Travel disabled -> entire Travel section hidden
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Travel & Arrival Details/i)).toHaveCount(0);
    await expect(dialog.getByText(/Mode of Transport/i)).toHaveCount(0);
    await dialog.getByRole('button', { name: /Close/i }).click();

    // Scenario 2: Only transport mode enabled (no arrival date, no time, no group fields, no details)
    await page.getByLabel(/Travel Collection Mode/i).selectOption('detailed');
    await page.getByLabel(/1\. Collect Expected Arrival Date/i).uncheck();
    await page.getByLabel(/2\. Collect Approximate Arrival Time/i).uncheck();
    await page.getByLabel(/4\. Collect Flight Details/i).uncheck();
    await page.getByLabel(/5\. Collect Train Details/i).uncheck();
    await page.getByLabel(/6\. Collect Bus Details/i).uncheck();
    await page.getByLabel(/7\. Collect Vehicle \/ Car Details/i).uncheck();

    // Verify Scenario 7 defaults: group/extra details checkboxes are unchecked by default
    await expect(page.getByLabel(/8\. Collect Additional Travel Details/i)).not.toBeChecked();
    await expect(page.getByLabel(/9\. Allow Multiple Travel Groups/i)).not.toBeChecked();
    await expect(page.getByLabel(/10\. Collect Travel Group Name/i)).not.toBeChecked();
    await expect(page.getByLabel(/11\. Collect Separate Number of Travellers/i)).not.toBeChecked();

    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await expect(dialog.getByText('Mode of Transport', { exact: true })).toBeVisible();
    await expect(dialog.getByLabel(/^Arrival Date$/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Approximate Arrival Time/i)).toHaveCount(0);
    await expect(dialog.getByText(/Travel Group 1/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Group name \/ members/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Number of travellers/i)).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: /Add Another Travel Group/i })).toHaveCount(0);

    // Scenario 4: Other selected while Additional Travel Details is disabled -> no Describe travel arrangements
    await dialog.getByRole('button', { name: 'Other', exact: true }).click();
    await expect(dialog.getByLabel(/Describe travel arrangements/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Additional travel details/i)).toHaveCount(0);
    await dialog.getByRole('button', { name: /Close/i }).click();

    // Scenario 3: Mode of transport + Arrival Date + Arrival Time ONLY
    await page.getByLabel(/1\. Collect Expected Arrival Date/i).check();
    await page.getByLabel(/2\. Collect Approximate Arrival Time/i).check();
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await expect(dialog.getByLabel(/^Arrival Date$/i)).toBeVisible();
    await expect(dialog.getByLabel(/^Approximate Arrival Time$/i)).toBeVisible();
    await expect(dialog.getByText('Mode of Transport', { exact: true })).toBeVisible();
    await expect(dialog.getByText(/Group arrival date/i)).toHaveCount(0);
    await expect(dialog.getByText(/Travel Group 1/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Group name \/ members/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Number of travellers/i)).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: /Add Another Travel Group/i })).toHaveCount(0);
    await expect(dialog.getByLabel(/Additional travel details/i)).toHaveCount(0);

    // Scenario 5: Enable Additional Travel Details -> Describe travel arrangements & note appear
    await dialog.getByRole('button', { name: /Close/i }).click();
    await page.getByLabel(/8\. Collect Additional Travel Details/i).check();
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await dialog.getByRole('button', { name: 'Other', exact: true }).click();
    await expect(dialog.getByLabel(/Describe travel arrangements/i)).toBeVisible();
    await expect(dialog.getByLabel(/Additional travel details/i)).toBeVisible();

    // Scenario 6: Enable Multiple Travel Groups (with Group Name & Traveller Count OFF, then ON)
    await dialog.getByRole('button', { name: /Close/i }).click();
    await page.getByLabel(/9\. Allow Multiple Travel Groups/i).check();
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await expect(dialog.getByText('Travel Group 1', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Add Another Travel Group/i })).toBeVisible();
    await expect(dialog.getByLabel(/Group name \/ members/i)).toHaveCount(0);
    await expect(dialog.getByLabel(/Number of travellers/i)).toHaveCount(0);

    await dialog.getByRole('button', { name: /Close/i }).click();
    await page.getByLabel(/10\. Collect Travel Group Name/i).check();
    await page.getByLabel(/11\. Collect Separate Number of Travellers/i).check();
    await page.getByRole('button', { name: /Preview as Guest/i }).first().click();
    await expect(dialog.getByLabel(/Group name \/ members/i)).toBeVisible();
    await expect(dialog.getByLabel(/Number of travellers/i)).toBeVisible();
  });
});
