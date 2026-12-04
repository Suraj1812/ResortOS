import { test, expect } from '@playwright/test';

// The AI endpoints are stubbed here (simulated responses), so this checks the chat UI only:
// earlier messages stay visible, history is sent with each question, and five is the limit.
test('assistant keeps the conversation and stops after five messages', async ({ page }) => {
  const sent: { prompt: string; history: { role: string; content: string }[] }[] = [];
  await page.route('**/api/ai/status', (route) =>
    route.fulfill({ json: { available: true, note: 'Simulated for this test.', budget: null } }),
  );
  await page.route('**/api/ai/answer', async (route) => {
    const body = route.request().postDataJSON() as (typeof sent)[number];
    sent.push(body);
    await route.fulfill({
      json: {
        text: `Simulated answer ${sent.length}`,
        source: 'measured',
        cached: false,
        inputTokens: 10,
        outputTokens: 5,
        costUsd: 0.0001,
      },
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Open ResortOS AI assistant' }).click();
  const dialog = page.getByRole('dialog');
  const box = dialog.getByLabel('Your question');
  const send = dialog.getByRole('button', { name: 'Ask your assistant' });

  for (let i = 1; i <= 5; i++) {
    await box.fill(`Question number ${i}`);
    await send.click();
    await expect(dialog.getByText(`Simulated answer ${i}`)).toBeVisible();
  }

  // Every earlier question and answer is still on screen.
  for (let i = 1; i <= 5; i++) {
    await expect(dialog.getByText(`Question number ${i}`)).toBeVisible();
    await expect(dialog.getByText(`Simulated answer ${i}`)).toBeAttached();
  }
  // Each request carried the conversation so far.
  expect(sent.map((s) => s.history.length)).toEqual([0, 2, 4, 6, 8]);
  expect(sent[4].history[6]).toEqual({ role: 'user', content: 'Question number 4' });
  expect(sent[4].history[7]).toEqual({ role: 'assistant', content: 'Simulated answer 4' });

  // A sixth message is blocked until the page is refreshed.
  await expect(dialog.getByText(/reached 5 messages in this chat/)).toBeVisible();
  await expect(box).toBeDisabled();
  await expect(send).toBeDisabled();

  await page.reload();
  await page.getByRole('button', { name: 'Open ResortOS AI assistant' }).click();
  await expect(page.getByRole('dialog').getByLabel('Your question')).toBeEnabled();
  await expect(page.getByText(/reached 5 messages/)).toHaveCount(0);
});

test('server refuses a sixth message in one conversation', async ({ request }) => {
  const pair = [
    { role: 'user', content: 'Oceanfront for six?' },
    { role: 'assistant', content: 'Try the Kona house.' },
  ];
  const response = await request.post('/api/ai/answer', {
    data: {
      mode: 'concierge',
      prompt: 'One more question',
      history: [...pair, ...pair, ...pair, ...pair, ...pair],
    },
  });
  expect(response.status()).toBe(400);
});
