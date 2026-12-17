import { expect, test } from '@playwright/test';

test.describe('Hamara Utsav Closing Section Welcoming Names', () => {
  test.describe.configure({ mode: 'serial' });

  test('Host enters multiline welcoming names (English & Hindi) and guest renders centred vertical lines without pills', async ({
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
    });

    // 1. Login as seeded host
    await page.goto('/login');
    await page.fill('input[type="email"]', 'ananya.kapoor@utsavly.local');
    await page.fill('input[type="password"]', 'HostPassword123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    // 2. Open Invitation Designer -> Card Designer -> Closing tab
    await page.goto('/dashboard/designer');
    const closingTab = page.getByRole('button', { name: 'Closing', exact: true });
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    const namesTextarea = page.getByRole('textbox', {
      name: /Looking Forward to Welcoming You \(One Name per Line\)/i,
    });
    await expect(namesTextarea).toBeVisible();

    const multilineNames = [
      'Shyam Sundar Sarswat',
      'Yogesh Sarswat',
      'Vikash Sarswat',
      'अविनाश सारस्वत',
    ].join('\n');
    await namesTextarea.fill(multilineNames);

    // Live preview checks: stacked vertically, no pills
    const previewContainer = page.getByTestId('closing-welcoming-names');
    await expect(previewContainer).toBeVisible();
    const previewParagraphs = previewContainer.locator('p');
    await expect(previewParagraphs).toHaveCount(4);
    await expect(previewParagraphs.nth(0)).toHaveText('Shyam Sundar Sarswat');
    await expect(previewParagraphs.nth(3)).toHaveText('अविनाश सारस्वत');

    // Save Draft & Publish live (if already published, unpublish first so publishedPayload refreshes)
    await page.getByRole('button', { name: /Save Draft/i }).evaluate((el) =>
      el.scrollIntoView({ behavior: 'instant', block: 'center' }),
    );
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Invitation draft saved/i)).toBeVisible();

    const unpublishBtn = page.getByRole('button', { name: /^Unpublish$/i });
    if (await unpublishBtn.isVisible()) {
      await unpublishBtn.click();
      await expect(page.getByRole('button', { name: /Publish Invitation/i })).toBeVisible();
    }
    const publishBtn = page.getByRole('button', { name: /Publish Invitation/i });
    await expect(publishBtn).toBeVisible();
    await publishBtn.click();
    await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible();

    const eventsRes = await page.evaluate(async () => {
      const tok = localStorage.getItem('utsavly_access_token');
      const r = await fetch('/api/v1/events', { headers: { Authorization: `Bearer ${tok}` } });
      return r.json();
    });
    const slug = eventsRes[0].slug;

    // 3. Open Guest Invitation and reveal Closing section
    await page.goto(`/${slug}`);
    await page.evaluate(() => {
      sessionStorage.clear();
      localStorage.removeItem('utsavly_access_token');
      localStorage.removeItem('utsavly_refresh_token');
    });
    await page.reload({ waitUntil: 'networkidle' });

    await page.getByText(/Tap/i).first().click();
    const closingSection = page.getByTestId('wedding-closing-section');
    await expect(closingSection).toBeVisible({ timeout: 10000 });
    await closingSection.scrollIntoViewIfNeeded();

    // Preserved closing design markers & invitation footer branding
    await expect(closingSection.getByText('॥ शुभ विवाह ॥')).toBeVisible();
    await expect(closingSection.getByText(/Looking Forward to Welcoming You/i)).toBeVisible();
    await expect(page.getByTestId('invitation-powered-by-footer')).toContainText(
      /Powered by Hamara Utsav/i,
    );

    // Verify vertical alignment, centre alignment, uniform typography, no pills
    const metrics = await page.evaluate(() => {
      const container = document.querySelector('[data-testid="closing-welcoming-names"]')!;
      const cRect = container.getBoundingClientRect();
      const items = [...container.querySelectorAll('p')].map((p) => {
        const r = p.getBoundingClientRect();
        const cs = getComputedStyle(p);
        return {
          text: p.textContent || '',
          top: r.top,
          bottom: r.bottom,
          centerX: r.left + r.width / 2,
          fontSize: cs.fontSize,
          fontWeight: cs.fontWeight,
          borderRadius: cs.borderRadius,
          borderWidth: cs.borderTopWidth,
          bg: cs.backgroundColor,
        };
      });
      const locEl = document.querySelector('[data-testid="closing-location-contact"]');
      return {
        containerCenterX: cRect.left + cRect.width / 2,
        containerBottom: cRect.bottom,
        items,
        locationTop: locEl ? locEl.getBoundingClientRect().top : null,
        locationFontSize: locEl ? getComputedStyle(locEl).fontSize : null,
      };
    });

    expect(metrics.items).toHaveLength(4);
    const firstFont = metrics.items[0].fontSize;
    const firstWeight = metrics.items[0].fontWeight;

    for (let i = 0; i < metrics.items.length; i++) {
      const item = metrics.items[i];
      expect(Math.abs(item.centerX - metrics.containerCenterX)).toBeLessThanOrEqual(3);
      expect(item.fontSize).toBe(firstFont);
      expect(item.fontWeight).toBe(firstWeight);
      expect(item.borderWidth).toBe('0px');
      expect(item.bg === 'rgba(0, 0, 0, 0)' || item.bg === 'transparent').toBe(true);
      if (i > 0) {
        expect(item.top).toBeGreaterThanOrEqual(metrics.items[i - 1].bottom - 1);
      }
    }

    // Location & contact block stays separate and below welcoming names
    if (metrics.locationTop !== null) {
      expect(metrics.locationTop).toBeGreaterThan(metrics.containerBottom);
    }

    expect(errors).toEqual([]);
  });
});
