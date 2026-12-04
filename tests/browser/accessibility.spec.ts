import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFileSync } from 'node:fs';
test('property, owner, admin and engineering pages meet automated WCAG AA checks', async ({
  page,
}) => {
  const results: Record<string, unknown> = {};
  // Contrast is judged on final colours; reduced motion renders reveals in their end state.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of ['/property/kapalua-ocean-house', '/owner', '/admin', '/lab']) {
    await page.goto(route);
    if (route === '/admin') await page.getByRole('button', { name: 'Enter admin console' }).click();
    if (route === '/owner') await page.getByRole('button', { name: 'Enter owner portal' }).click();
    // Measure the settled page, not text halfway through an entrance fade.
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity),
    );
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    results[route] = report.violations;
  }
  writeFileSync('docs/evidence/accessibility-pages.json', JSON.stringify(results, null, 2));
  for (const [route, violations] of Object.entries(results)) expect(violations, route).toEqual([]);
});
test('mobile navigation and sign-in support accessible controls and Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Saved homes' })).toBeVisible();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.getByRole('link', { name: /For owners/ }).click();
  await expect(page).toHaveURL(/\/owner$/);
  await expect(page.getByRole('button', { name: 'Toggle navigation' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await page.getByRole('button', { name: /Sign in/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goto('/');
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(report.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('filters, galleries and checkout trap focus and close with Escape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore all stays', exact: true }).click();
  const filters = page.getByRole('button', { name: 'Filters', exact: true });
  await filters.click();
  const filterDialog = page.getByRole('dialog', { name: 'Filter homes' });
  await expect(filterDialog).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Close filters' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(filterDialog).not.toBeVisible();
  await expect(filters).toBeFocused();
  await page.goto('/property/kapalua-ocean-house');
  await page.getByRole('button', { name: 'Open property gallery' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Property gallery' })).not.toBeVisible();
  await page.getByLabel('Booking check in').fill('2035-06-10');
  await page.getByLabel('Booking check out').fill('2035-06-14');
  await page.getByRole('button', { name: 'Reserve your stay' }).click();
  await expect(page.getByRole('dialog', { name: 'Complete reservation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Complete reservation' })).not.toBeVisible();
});

test('portal selection navigates and the compact account header fits at 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: /Sign in/ }).click();
  await page.getByRole('button', { name: /Owner portal/ }).click();
  await expect(page).toHaveURL(/\/owner$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: /Account/ }).click();
  await page.getByRole('button', { name: /Admin console/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
