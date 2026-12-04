import { test, expect } from '@playwright/test';

test('every page exposes complete sharing metadata in server HTML', async ({ request, page }) => {
  const paths = ['/', '/collections', '/favorites', '/owner', '/admin', '/lab'];
  for (const path of paths) {
    const response = await request.get(path, { headers: { 'User-Agent': 'WhatsApp/2.0' } });
    expect(response.status()).toBe(200);
    const html = await response.text();
    await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''));
    for (const selector of [
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image"]',
      'meta[property="og:url"]',
      'meta[name="twitter:title"]',
      'meta[name="twitter:description"]',
      'meta[name="twitter:image"]',
    ]) {
      await expect(page.locator(selector)).toHaveCount(1);
      expect(await page.locator(selector).getAttribute('content')).toBeTruthy();
    }
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(image).toBe('http://localhost:4000/assets/brand/share-resortos-v4.jpg');
    expect((await request.get(image!)).headers()['content-type']).toContain('image/jpeg');
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
      'content',
      '1200',
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'http://localhost:4000' + path,
    );
    if (path !== '/' && path !== '/collections') {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        'noindex, nofollow',
      );
    }
  }
});

test('property metadata stays in sync when navigating back to collections', async ({ page }) => {
  await page.goto('/property/kapalua-ocean-house');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    /Kapalua Ocean House/,
  );
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    'http://localhost:4000/assets/stays/tropical-villa.jpg',
  );
  await expect(page.locator('meta[property="og:image:width"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Collections', exact: true }).click();
  await expect(page).toHaveTitle('Hawaiʻi Vacation Home Collections | ResortOS');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    /share-resortos-v4.jpg$/,
  );
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
});
