import { test, expect } from '@playwright/test';

const VIEWPORTS = [320, 375, 430, 768, 1024, 1440];

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label} overflowed horizontally (${metrics.scrollWidth} > ${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe('Responsive Layout Audit Across 6 Viewports', () => {
  test('Public pages (Landing, Login, Register) fit all viewports without horizontal overflow', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 800 });

      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await assertNoHorizontalOverflow(page, `Landing @ ${width}px`);

      if (width < 992) {
        const toggler = page.getByRole('button', { name: /open navigation/i });
        await expect(toggler).toBeVisible();
      }

      await page.goto('/login');
      await assertNoHorizontalOverflow(page, `Login @ ${width}px`);

      await page.goto('/register');
      await assertNoHorizontalOverflow(page, `Register @ ${width}px`);
    }

    expect(pageErrors).toEqual([]);
  });

  test('All four role dashboards fit 320px, 375px, 768px, and 1440px without overflow', async ({ page }) => {
    const accounts = [
      { role: 'admin', identifier: '9990000001', url: '/admin' },
      { role: 'receptionist', identifier: '9990000002', url: '/receptionist' },
      { role: 'doctor', identifier: '9990000003', url: '/doctor' },
    ];

    for (const acc of accounts) {
      await page.goto('/login');
      await page.getByLabel(/email or phone/i).fill(acc.identifier);
      await page.getByLabel(/^password/i).fill('Password123');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL(new RegExp(`${acc.url}$`));

      for (const width of [320, 375, 430, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.waitForTimeout(150);
        await assertNoHorizontalOverflow(page, `${acc.role} @ ${width}px`);
      }

      const logoutBtn = page.getByRole('button', { name: /logout/i });
      if (!(await logoutBtn.isVisible().catch(() => false))) {
        await page.getByRole('button', { name: /open navigation/i }).click();
      }
      await logoutBtn.click();
    }
  });
});
