import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFileSync } from 'node:fs';
test('SSR meaningful content is equivalent for human and crawler, hydration is clean', async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const human = await request.get('/');
  const bot = await request.get('/', { headers: { 'User-Agent': 'GPTBot' } });
  expect(human.status()).toBe(200);
  expect(bot.headers()['x-render-audience']).toBe('crawler');
  for (const html of [await human.text(), await bot.text()]) {
    expect(html).toContain('Kapalua Ocean House');
    expect(html).toContain('Somewhere');
    expect(html).toContain('ngh=');
  }
  await page.goto('/');
  await expect(page.locator('ro-root')).toHaveCount(1);
  await expect(page.locator('.site-header')).toHaveCount(1);
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('.property-card')).toHaveCount(6);
  await page.getByRole('button', { name: 'Save Kapalua Ocean House', exact: true }).click();
  await page.getByRole('link', { name: /Saved/ }).click();
  await expect(page.locator('.property-card')).toHaveCount(1);
  expect(errors.filter((x) => /NG05\d\d|hydration/i.test(x))).toEqual([]);
});
test('navigation stays visible after scrolling and route changes', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['/', '/property/kapalua-ocean-house', '/collections']) {
      await page.goto(route);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('.site-header')).toHaveCount(1);
      await page.evaluate(() => window.scrollTo(0, 600));
      await expect.poll(async () => (await page.locator('.site-header').boundingBox())?.y).toBe(0);
      await expect(
        page.getByRole('link', { name: 'ResortOS home', exact: true }).first(),
      ).toBeVisible();
      if (width < 761) {
        await page.getByRole('button', { name: 'Toggle navigation' }).click();
      }
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    }
  }
});
test('footer clears the listing cards and floating assistant', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await expect(page.locator('.footer-note')).toBeVisible();
    await expect(page.locator('.photo-dots')).toHaveCount(0);
    await expect(page.locator('.property-tag')).toHaveCount(0);
    const footer = await page.locator('.site-footer').boundingBox();
    const lastCard = await page.locator('.property-card').last().boundingBox();
    expect(footer!.y - (lastCard!.y + lastCard!.height)).toBeGreaterThanOrEqual(40);
    await expect(page.getByRole('button', { name: 'Open ResortOS AI assistant' })).toBeVisible();
    const launcher = await page.locator('.assistant-launcher').boundingBox();
    const note = await page.locator('.footer-note').evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
    const overlaps =
      note!.x < launcher!.x + launcher!.width &&
      note!.x + note!.width > launcher!.x &&
      note!.y < launcher!.y + launcher!.height &&
      note!.y + note!.height > launcher!.y;
    expect(overlaps).toBe(false);
  }
});
test('filters, gallery and booking persist through the API', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore all stays', exact: true }).click();
  await page.getByRole('button', { name: 'Private pools', exact: true }).click();
  await expect(page.locator('.property-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: /Show 4 homes/ }).click();
  await page.locator('.property-card h3 a').first().click();
  await page.getByRole('button', { name: 'Open property gallery' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Next photo' }).click();
  await page.getByRole('button', { name: 'Immersive view' }).click();
  await expect(page.locator('#immersive-stage canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Close immersive view' }).click();
  // The store persists between runs, so pick a window no earlier run has booked.
  const propertyId = new URL(page.url()).pathname.split('/').pop()!;
  const booked = (await (await page.request.get(`/api/availability/${propertyId}`)).json()) as {
    start: string;
    end: string;
  }[];
  const day = (date: Date) => date.toISOString().slice(0, 10);
  const isFree = (from: Date) =>
    booked.every((r) => r.end <= day(from) || r.start >= day(new Date(+from + 3 * 86400000)));
  let start = new Date(Date.UTC(2028, 0, 1 + Math.floor(Math.random() * 1000)));
  while (!isFree(start)) start = new Date(+start + 4 * 86400000);
  const end = new Date(+start + 3 * 86400000);
  await page.getByLabel('Booking check in').fill(start.toISOString().slice(0, 10));
  await page.getByLabel('Booking check out').fill(end.toISOString().slice(0, 10));
  await page.getByRole('button', { name: 'Reserve your stay' }).click();
  await page.getByRole('textbox', { name: 'Full name' }).fill('Browser Test Guest');
  await page.getByRole('textbox', { name: 'Email address' }).fill('browser@example.com');
  await page.getByRole('button', { name: 'Confirm reservation' }).click();
  await expect(page.getByText('Reservation confirmed')).toBeVisible();
  const reference = await page.locator('.confirmation-id').textContent();
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Enter admin console' }).click();
  await page.getByRole('textbox', { name: 'Search reservations' }).fill(reference!.trim());
  await expect(page.locator('.ag-center-cols-container')).toContainText(reference!.trim());
});
test('admin session authorization and reservation grid', async ({ page, request }) => {
  expect((await request.get('/api/private/bookings')).status()).toBe(403);
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Enter admin console' }).click();
  await expect(page.getByText(/Reservations$/).first()).toBeVisible();
  await expect(
    page.locator('ag-grid-angular').or(page.getByRole('heading', { name: 'No reservations yet' })),
  ).toBeVisible();
  await page.screenshot({ path: 'docs/evidence/admin-desktop.png', fullPage: true });
});
test('structured data, accessibility and responsive screenshots', async ({ page }) => {
  await page.goto('/property/kapalua-ocean-house');
  const schema = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) || '{}',
  );
  expect(schema['@graph'][0]['@type']).toBe('VacationRental');
  expect(schema['@graph'][0].containsPlace.occupancy.value).toBe(8);
  await page.goto('/');
  await page.setViewportSize({ width: 1440, height: 1080 });
  // The first-visit loading screen removes itself once the hero has landed.
  await expect(page.locator('#boot')).toHaveCount(0, { timeout: 8000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'docs/evidence/guest-desktop.png', fullPage: true });
  const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  writeFileSync('docs/evidence/accessibility.json', JSON.stringify(a11y.violations, null, 2));
  expect(a11y.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'docs/evidence/guest-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('owner report and actual browser benchmark', async ({ page }) => {
  await page.goto('/owner');
  await expect(page.getByRole('heading', { name: 'Owner sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Enter owner portal' }).click();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  await expect(page.getByText('Booked revenue')).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'docs/evidence/owner-desktop.png', fullPage: true });
  await page.goto('/lab');
  await page.getByRole('button', { name: /Grid performance/ }).click();
  await page.getByRole('button', { name: 'Run browser benchmark' }).click();
  await expect(page.locator('pre')).toContainText('baselineDOMMs');
  const result = await page.evaluate(() => localStorage.getItem('resortos-benchmark'));
  writeFileSync('docs/evidence/benchmark.json', result || '{}');
  await page.getByRole('button', { name: /SEO & answer engines/ }).click();
  await page.getByRole('button', { name: 'Validate property JSON-LD' }).click();
  await expect(page.locator('pre')).toContainText('"valid": true');
});
test('map markers stay synchronized with property filters', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore all stays', exact: true }).click();
  await page.getByRole('button', { name: 'Map view', exact: true }).click();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('.map-price')).toHaveCount(6);
  await page.getByRole('button', { name: 'Private pools', exact: true }).click();
  await expect(page.locator('.map-price')).toHaveCount(4);
  await page.getByRole('button', { name: 'Grid view', exact: true }).click();
  await expect(page.locator('.property-card')).toHaveCount(4);
});
