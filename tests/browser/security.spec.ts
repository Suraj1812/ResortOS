import { test, expect } from '@playwright/test';
test('server rejects invalid booking requests and cross-origin writes', async ({ request }) => {
  const bad = await request.post('/api/bookings', {
    data: {
      propertyId: 'kapalua-ocean-house',
      start: '2027-01-01',
      end: '2027-01-03',
      guests: 999,
      name: 'Test Guest',
      email: 'test@example.com',
    },
  });
  expect(bad.status()).toBe(400);
  expect(
    (
      await request.post('/api/session', {
        headers: { Origin: 'https://untrusted.example' },
        data: { role: 'admin' },
      })
    ).status(),
  ).toBe(403);
});
test('overlapping bookings conflict while adjacent stays remain valid', async ({ request }) => {
  // The store persists between runs, so pick a window no earlier run has booked.
  const booked = (await (await request.get('/api/availability/poipu-beach-house')).json()) as {
    start: string;
    end: string;
  }[];
  const day = (date: Date) => date.toISOString().slice(0, 10);
  const isFree = (from: Date) => {
    const a = day(from);
    const b = day(new Date(+from + 3 * 86400000));
    return booked.every((r) => r.end <= a || r.start >= b);
  };
  let start = new Date(Date.UTC(2040, 0, 1 + Math.floor(Math.random() * 3000)));
  while (!isFree(start)) start = new Date(+start + 4 * 86400000);
  const middle = new Date(+start + 86400000);
  const end = new Date(+start + 2 * 86400000);
  const last = new Date(+start + 3 * 86400000);
  const payload = {
    propertyId: 'poipu-beach-house',
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    guests: 2,
    name: 'Conflict Test',
    email: 'conflict@example.com',
  };
  expect((await request.post('/api/bookings', { data: payload })).status()).toBe(201);
  expect(
    (
      await request.post('/api/bookings', {
        data: { ...payload, start: middle.toISOString().slice(0, 10) },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await request.post('/api/bookings', {
        data: { ...payload, start: payload.end, end: last.toISOString().slice(0, 10) },
      })
    ).status(),
  ).toBe(201);
});
test('AI transparently reports unavailable integrations and never returns synthetic answers', async ({
  page,
  request,
}) => {
  const status = await request.get('/api/ai/status');
  expect(status.status()).toBe(200);
  const data = (await status.json()) as { available: boolean };
  test.skip(
    data.available,
    'Live credentials require a separately authorized provider smoke test.',
  );
  expect(
    (
      await request.post('/api/ai/answer', { data: { mode: 'concierge', prompt: 'Find a home' } })
    ).status(),
  ).toBe(503);
  await page.goto('/');
  await page.getByRole('button', { name: 'Open ResortOS AI assistant' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText(/Server credentials required/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ask your assistant' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
test('rendering inspector compares actual server and hydrated headings', async ({ page }) => {
  await page.goto('/lab');
  await page.getByRole('button', { name: /SSR & hydration/ }).click();
  await page.getByRole('button', { name: 'Compare server and browser' }).click();
  await expect(page.locator('pre')).toContainText('"meaningfulContentEquivalent": true', {
    timeout: 20000,
  });
});
test('manual visibility evidence survives reload without a hydration mismatch', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/lab');
  await page.getByRole('button', { name: /AI visibility/ }).click();
  await page.getByLabel('Query', { exact: true }).fill('Constructed test query');
  await page.getByLabel('Citation URL').fill('https://example.com/test-evidence');
  await page
    .getByLabel('Evidence / manual notes')
    .fill('Constructed browser regression fixture. No real external citation claimed.');
  await page.getByRole('button', { name: 'Save manual observation' }).click();
  await page.reload();
  await page.getByRole('button', { name: /AI visibility/ }).click();
  await expect(page.getByText('Constructed test query')).toBeVisible();
  expect(errors.filter((message) => /NG05\d\d/.test(message))).toEqual([]);
});
