import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

for (const probe of [
  { path: 'apps/resortos/src/app.component.html', tag: 'header' },
  { path: 'libs/guest/src/discovery/discovery-page.component.html', tag: 'main' },
]) {
  test(`template reload preserves one page: ${probe.tag}`, async ({ page }) => {
    const original = readFileSync(probe.path, 'utf8');
    await page.goto('/');
    await expect(page.locator('main')).toHaveCount(1);
    await page.evaluate(() => {
      document.documentElement.dataset['reloadDocument'] = 'before';
    });
    try {
      writeFileSync(
        probe.path,
        original.replace(`<${probe.tag} `, `<${probe.tag} data-reload-probe="active" `),
      );
      await expect(page.locator('[data-reload-probe="active"]')).toBeVisible();
      await expect(page.locator('html')).not.toHaveAttribute('data-reload-document', 'before');
      await page.reload();
      await expect(page.locator('ro-root')).toHaveCount(1);
      await expect(page.locator('.site-header')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('.property-card')).toHaveCount(6);
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 600));
      await expect.poll(async () => (await page.locator('.site-header').boundingBox())?.y).toBe(0);
    } finally {
      writeFileSync(probe.path, original);
      await expect(page.locator('[data-reload-probe]')).toHaveCount(0);
    }
  });
}
