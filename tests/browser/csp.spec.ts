import { expect, test } from '@playwright/test';

test('SSR gives each response a matching unique CSP nonce', async ({ request }) => {
  const responses = await Promise.all(
    ['/', '/property/kapalua-ocean-house', '/', '/lab'].map((path) => request.get(path)),
  );
  const nonces = [];
  for (const response of responses) {
    expect(response.status()).toBe(200);
    const policy = response.headers()['content-security-policy'];
    const nonce = policy?.match(/script-src 'self' 'nonce-([A-Za-z0-9+/]{24})'/)?.[1];
    expect(nonce).toBeTruthy();
    expect(
      policy?.split(';').find((directive) => directive.trim().startsWith('script-src')),
    ).not.toMatch(/unsafe-inline|unsafe-eval/);
    expect(response.headers()['cache-control']).toContain('no-store');
    const html = await response.text();
    expect(html).toContain(`ngcspnonce="${nonce}"`);
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    const replay = scripts.filter(
      ([, attributes, content]) =>
        attributes.includes('ng-event-dispatch-contract') ||
        content.includes('__jsaction_bootstrap('),
    );
    expect(replay).toHaveLength(2);
    for (const [, attributes] of replay) expect(attributes).toContain(`nonce="${nonce}"`);
    nonces.push(nonce);
  }
  expect(new Set(nonces).size).toBe(responses.length);
});

test('strict CSP permits event capture before Angular hydration', async ({ page }) => {
  const failures: string[] = [];
  page.on('console', (message) => {
    if (/Content Security Policy|violates.*script-src/i.test(message.text()))
      failures.push(message.text());
  });
  page.on('pageerror', (error) => failures.push(error.message));

  let releaseMain!: () => void;
  const ready = new Promise<void>((resolve) => (releaseMain = resolve));
  await page.route('**/main-*.js', async (route) => {
    await ready;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.getByRole('button', { name: 'Open ResortOS AI assistant' })).toBeVisible();
    expect(
      await page.evaluate(() =>
        Boolean((window as unknown as { __jsaction_bootstrap?: unknown }).__jsaction_bootstrap),
      ),
    ).toBe(true);
    await page.getByRole('button', { name: 'Open ResortOS AI assistant' }).click();
    releaseMain();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(failures).toEqual([]);
  } finally {
    releaseMain();
  }
});
