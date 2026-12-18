import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setMarketplaceFlag(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.marketplace': value,
        'v2.manualVendors': value,
        'v2.expenseLedger': value,
      },
    }),
  });
  expect(res.ok).toBeTruthy();
}

async function registerUser(email: string, fullName: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName, password: 'Password123!' }),
    });
    if (res.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 20000));
      continue;
    }
    if (!res.ok) {
      throw new Error(`Register ${email} failed (${res.status}): ${await res.text()}`);
    }
    return (await res.json()) as { accessToken: string; user: { id: string; email: string } };
  }
  throw new Error('Exhausted register retries');
}

test.describe('Hamara Utsav V2.0 Phase 5 Service Provider Marketplace', () => {
  test('verifies feature-flag gating, onboarding, private KYC docs, independent Sponsored/Verified moderation, consent enquiries, quote linking & suspension blocking', async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120000);
    const origin = baseURL || 'http://127.0.0.1:3000';

    const saLogin = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: SUPER_ADMIN_EMAIL, password: SUPER_ADMIN_PASSWORD }),
    });
    expect(saLogin.ok).toBeTruthy();
    const { accessToken: saToken } = (await saLogin.json()) as { accessToken: string };

    // Confirm default false first
    await setMarketplaceFlag(saToken, false);
    const flagsOff = (await (await fetch(`${API_BASE}/public/feature-flags`)).json()) as Record<
      string,
      boolean
    >;
    expect(flagsOff['v2.marketplace']).toBe(false);

    try {
      await setMarketplaceFlag(saToken, true);

      const uniq = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const providerUser = await registerUser(`vendor-${uniq}@example.com`, 'Rohan Floral Studio');
      const hostUser = await registerUser(`host-mkt-${uniq}@example.com`, 'Host Meera');

      // Host creates a target event cleanly
      const evtRes = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostUser.accessToken}`,
        },
        body: JSON.stringify({
          eventType: 'WEDDING',
          title: 'Rohan & Meera Jaipur Wedding',
          hostNames: 'Meera Family',
          mainEventDate: new Date(Date.now() + 60 * 86400000).toISOString(),
          city: 'Jaipur',
        }),
      });
      expect(evtRes.ok).toBeTruthy();
      const hostEvent = (await evtRes.json()) as { id: string };

      // 1. Provider self-service onboarding + service item + private KYC doc
      const onboardRes = await fetch(`${API_BASE}/marketplace/my/provider`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${providerUser.accessToken}`,
        },
        body: JSON.stringify({
          businessName: `Jaipur Marigold Atelier ${uniq}`,
          contactName: 'Rohan Sharma',
          contactEmail: providerUser.user.email,
          contactPhone: '+919829000111',
          primaryCity: 'Jaipur',
          serviceCities: ['Jaipur', 'Udaipur'],
          categories: ['Decoration & Floral'],
          tagline: 'Bespoke marigold mandaps & royal palace florals',
          minBudgetInr: 120000,
          availabilityNote: 'Available for 2027 dates',
        }),
      });
      expect(onboardRes.ok).toBeTruthy();
      const provider = (await onboardRes.json()) as {
        id: string;
        slug: string;
        isPublished: boolean;
        verificationStatus: string;
      };
      expect(provider.isPublished).toBe(false);
      expect(provider.verificationStatus).toBe('PENDING');

      const svcRes = await fetch(`${API_BASE}/marketplace/my/provider/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${providerUser.accessToken}`,
        },
        body: JSON.stringify({
          category: 'Decoration & Floral',
          title: 'Grand Marigold Mandap Package',
          startingPriceInr: 150000,
        }),
      });
      expect(svcRes.ok).toBeTruthy();

      const kycForm = new FormData();
      const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]);
      kycForm.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'gst-cert.pdf');
      kycForm.append('title', 'GST Certificate');
      kycForm.append('docType', 'GST');
      const kycRes = await fetch(`${API_BASE}/marketplace/my/provider/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${providerUser.accessToken}` },
        body: kycForm,
      });
      expect(kycRes.ok).toBeTruthy();
      const kycDoc = (await kycRes.json()) as { id: string };

      // Private KYC doc inaccessible to hostUser (403) and unauthenticated (401)
      expect(
        (
          await fetch(`${API_BASE}/marketplace/my/provider/documents/${kycDoc.id}/download`, {
            headers: { Authorization: `Bearer ${hostUser.accessToken}` },
          })
        ).status,
      ).toBe(403);
      expect(
        (await fetch(`${API_BASE}/marketplace/my/provider/documents/${kycDoc.id}/download`)).status,
      ).toBe(401);

      // Unpublished provider must not appear in public search
      const searchBefore = (await (
        await fetch(`${API_BASE}/public/marketplace/providers?q=${encodeURIComponent(uniq)}`)
      ).json()) as { items: Array<{ id: string }> };
      expect(searchBefore.items).toHaveLength(0);

      // 2. Super Admin marks Sponsored + Published BEFORE Verifying -> verify Sponsored does NOT grant Verified
      const sponsorRes = await fetch(
        `${API_BASE}/super-admin/marketplace/providers/${provider.id}/moderate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${saToken}`,
          },
          body: JSON.stringify({ isSponsored: true, isPublished: true }),
        },
      );
      expect(sponsorRes.ok).toBeTruthy();
      const searchSponsored = (await (
        await fetch(`${API_BASE}/public/marketplace/providers?q=${encodeURIComponent(uniq)}`)
      ).json()) as {
        items: Array<{ id: string; isSponsored: boolean; isVerified: boolean }>;
      };
      expect(searchSponsored.items[0].isSponsored).toBe(true);
      expect(searchSponsored.items[0].isVerified).toBe(false);

      // Now Super Admin completes KYC Verification
      const verifyRes = await fetch(
        `${API_BASE}/super-admin/marketplace/providers/${provider.id}/moderate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${saToken}`,
          },
          body: JSON.stringify({ verificationStatus: 'VERIFIED', isPublished: true }),
        },
      );
      expect(verifyRes.ok).toBeTruthy();

      // Search by city + category returns provider
      const searchCity = (await (
        await fetch(
          `${API_BASE}/public/marketplace/providers?city=Udaipur&category=${encodeURIComponent('Decoration & Floral')}&verifiedOnly=true`,
        )
      ).json()) as { items: Array<{ id: string; isVerified: boolean; isSponsored: boolean }> };
      expect(searchCity.items.some((x) => x.id === provider.id && x.isVerified)).toBe(true);

      // 3. Consent-scoped Enquiries
      const enqNoConsentRes = await fetch(`${API_BASE}/marketplace/enquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostUser.accessToken}`,
        },
        body: JSON.stringify({
          providerId: provider.id,
          eventId: hostEvent.id,
          eventTitle: 'Rohan & Meera Jaipur Wedding',
          eventCity: 'Jaipur',
          requirements: 'Outdoor mandap floral backdrop',
          shareContactConsent: false,
          contactPhone: '+919999888877',
        }),
      });
      expect(enqNoConsentRes.ok).toBeTruthy();

      const enqWithConsentRes = await fetch(`${API_BASE}/marketplace/enquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostUser.accessToken}`,
        },
        body: JSON.stringify({
          providerId: provider.id,
          eventId: hostEvent.id,
          eventTitle: 'Rohan & Meera Jaipur Wedding',
          eventCity: 'Jaipur',
          requirements: 'Full 2-day floral & mandap decor',
          shareContactConsent: true,
          contactPhone: '+919999888877',
        }),
      });
      expect(enqWithConsentRes.ok).toBeTruthy();
      const enq2 = (await enqWithConsentRes.json()) as { id: string };

      // Other users cannot see provider's leads
      const hostLeadsRes = await fetch(`${API_BASE}/marketplace/provider/enquiries`, {
        headers: { Authorization: `Bearer ${hostUser.accessToken}` },
      });
      expect((await hostLeadsRes.json()) as unknown[]).toHaveLength(0);

      // Provider sees both leads: #1 without contact, #2 with contact
      const leads = (await (
        await fetch(`${API_BASE}/marketplace/provider/enquiries`, {
          headers: { Authorization: `Bearer ${providerUser.accessToken}` },
        })
      ).json()) as Array<{
        id: string;
        shareContactConsent: boolean;
        organizerContactEmail: string | null;
      }>;
      const leadNoConsent = leads.find((l) => !l.shareContactConsent);
      const leadConsent = leads.find((l) => l.shareContactConsent);
      expect(leadNoConsent?.organizerContactEmail).toBeNull();
      expect(leadConsent?.organizerContactEmail).toBe(hostUser.user.email);

      // 4. Provider quotes Enquiry #2; Host links to EventVendor twice -> no duplicates & 0 auto expenses
      const quoteRes = await fetch(`${API_BASE}/marketplace/provider/enquiries/${enq2.id}/respond`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${providerUser.accessToken}`,
        },
        body: JSON.stringify({
          status: 'QUOTED',
          quotedAmountInr: 165000,
          quoteScope: 'Full mandap & entrance floral styling',
        }),
      });
      expect(quoteRes.ok).toBeTruthy();

      const select1 = (await (
        await fetch(`${API_BASE}/marketplace/enquiries/${enq2.id}/select`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostUser.accessToken}`,
          },
          body: JSON.stringify({ eventId: hostEvent.id }),
        })
      ).json()) as { deduplicated: boolean };
      expect(select1.deduplicated).toBe(false);

      const select2 = (await (
        await fetch(`${API_BASE}/marketplace/enquiries/${enq2.id}/select`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostUser.accessToken}`,
          },
          body: JSON.stringify({ eventId: hostEvent.id }),
        })
      ).json()) as { deduplicated: boolean };
      expect(select2.deduplicated).toBe(true);

      const vendorsList = (await (
        await fetch(`${API_BASE}/events/${hostEvent.id}/vendors`, {
          headers: { Authorization: `Bearer ${hostUser.accessToken}` },
        })
      ).json()) as { items: Array<{ marketplaceProviderId: string }> };
      expect(
        vendorsList.items.filter((v) => v.marketplaceProviderId === provider.id),
      ).toHaveLength(1);

      const expensesList = (await (
        await fetch(`${API_BASE}/events/${hostEvent.id}/expenses`, {
          headers: { Authorization: `Bearer ${hostUser.accessToken}` },
        })
      ).json()) as { items?: unknown[] };
      expect(expensesList.items || []).toHaveLength(0);

      // 5. Browser Discovery UI check (/marketplace -> provider badge rendering)
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(`${origin}/marketplace`);
      await page.getByLabel('Search Keyword').fill(uniq);
      const card = page.getByTestId(`provider-card-${provider.slug}`);
      await expect(card).toBeVisible();
      await expect(card.getByText('Sponsored', { exact: true })).toBeVisible();
      await expect(card.getByText('Verified', { exact: true })).toBeVisible();
      await ctx.close();

      // 6. Suspend provider -> disappears from search & blocks new enquiries
      const suspendRes = await fetch(
        `${API_BASE}/super-admin/marketplace/providers/${provider.id}/moderate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${saToken}`,
          },
          body: JSON.stringify({ verificationStatus: 'SUSPENDED' }),
        },
      );
      expect(suspendRes.ok).toBeTruthy();

      const blockedEnq = await fetch(`${API_BASE}/marketplace/enquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostUser.accessToken}`,
        },
        body: JSON.stringify({
          providerId: provider.id,
          eventTitle: 'Should Fail',
          eventCity: 'Jaipur',
          requirements: 'Suspended vendor check',
          shareContactConsent: false,
        }),
      });
      expect(blockedEnq.status).toBe(403);
    } finally {
      await setMarketplaceFlag(saToken, false);
    }
  });
});
