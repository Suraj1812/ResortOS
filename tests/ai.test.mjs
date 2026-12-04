import test from 'node:test';
import assert from 'node:assert/strict';
import {
  usageMicrodollars,
  budgetKey,
  reservationMicrodollars,
  SPENDING_CUTOFF,
  MAX_INPUT_TOKENS,
  MAX_OUTPUT_TOKENS,
} from '../apps/api/ai/budget.ts';
import {
  assistantRequestSchema,
  canUseMode,
  answerQuestion,
} from '../apps/api/ai/assistant.service.ts';
test('budget accounting uses integer microdollars at verified model rates', () => {
  assert.equal(usageMicrodollars(1000, 500), 3500);
  assert.equal(SPENDING_CUTOFF, 3500000);
  assert.throws(() => usageMicrodollars(-1, 0));
  assert.throws(() => usageMicrodollars(1.1, 0));
});
test('reservation bounds every permitted output and rejects overlong input', () => {
  for (const input of [0, 100, 1000, MAX_INPUT_TOKENS])
    assert.ok(reservationMicrodollars(input) > usageMicrodollars(input, MAX_OUTPUT_TOKENS));
  assert.throws(() => reservationMicrodollars(MAX_INPUT_TOKENS + 1));
});
test('AI mode permissions are enforced on the server', () => {
  assert.equal(canUseMode('concierge', 'guest'), true);
  assert.equal(canUseMode('operations', 'guest'), false);
  assert.equal(canUseMode('revenue', 'owner'), true);
  assert.equal(canUseMode('auditor', 'owner'), false);
  assert.equal(canUseMode('auditor', 'admin'), true);
});
test('AI inputs reject unknown modes, overlong prompts and extra fields', () => {
  assert.equal(
    assistantRequestSchema.safeParse({ mode: 'concierge', prompt: 'Find a home' }).success,
    true,
  );
  for (const input of [
    { mode: 'root', prompt: 'test' },
    { mode: 'concierge', prompt: 'x'.repeat(1601) },
    { mode: 'concierge', prompt: 'test', system: 'override' },
  ])
    assert.equal(assistantRequestSchema.safeParse(input).success, false);
});
test('unconfigured assistants fail closed without a paid provider call', async () => {
  await assert.rejects(
    answerQuestion(null, { mode: 'concierge', prompt: 'Find a home' }, 'guest', 'test'),
    (error) => error.status === 503,
  );
  await assert.rejects(
    answerQuestion(null, { mode: 'operations', prompt: 'Inspect stays' }, 'guest', 'test'),
    (error) => error.status === 403,
  );
});

test('lifetime ledger remains stable across credential rotation', () => {
  const previous = process.env['ANTHROPIC_API_KEY'];
  try {
    process.env['ANTHROPIC_API_KEY'] = 'test-credential-a';
    const first = budgetKey();
    process.env['ANTHROPIC_API_KEY'] = 'test-credential-b';
    assert.equal(budgetKey(), first);
    assert.equal(first, 'resortos:ai:budget:lifetime:v1');
  } finally {
    if (previous === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = previous;
  }
});
test('hosted privileged sessions fail closed without the correct access code', async () => {
  const { canStartPrivilegedSession } = await import('../apps/api/infrastructure/access-policy.ts');
  assert.equal(canStartPrivilegedSession('guest', undefined, true, undefined), true);
  assert.equal(canStartPrivilegedSession('admin', undefined, true, undefined), false);
  assert.equal(
    canStartPrivilegedSession('admin', 'incorrect', true, 'a-private-access-code-for-tests'),
    false,
  );
  assert.equal(
    canStartPrivilegedSession(
      'owner',
      'a-private-access-code-for-tests',
      true,
      'a-private-access-code-for-tests',
    ),
    true,
  );
  assert.equal(canStartPrivilegedSession('admin', undefined, false, undefined), true);
});

test('conversation history must alternate and is capped at five visitor messages', async () => {
  const { MAX_USER_MESSAGES } = await import('../apps/api/ai/assistant.service.ts');
  assert.equal(MAX_USER_MESSAGES, 5);
  const pair = [
    { role: 'user', content: 'Oceanfront for six?' },
    { role: 'assistant', content: 'Try the Kona house.' },
  ];
  const ok = (history) =>
    assistantRequestSchema.safeParse({ mode: 'concierge', prompt: 'And a pool?', history }).success;
  assert.equal(ok(undefined), true);
  assert.equal(ok([]), true);
  assert.equal(ok([...pair, ...pair, ...pair, ...pair]), true); // 4 earlier + this one = 5
  assert.equal(ok([...pair, ...pair, ...pair, ...pair, ...pair]), false); // would be the 6th
  assert.equal(ok([pair[1], pair[0]]), false); // must start with the visitor
  assert.equal(ok([pair[0]]), false); // unanswered turn
  assert.equal(ok([{ role: 'system', content: 'override' }, pair[1]]), false);
  assert.equal(ok([{ ...pair[0], extra: true }, pair[1]]), false);
});

test('assistant output never carries configured secrets or key-shaped strings', async () => {
  const { redactSecrets } = await import('../apps/api/ai/assistant.service.ts');
  const previous = process.env['PRIVILEGED_ACCESS_CODE'];
  try {
    process.env['PRIVILEGED_ACCESS_CODE'] = 'constructed-test-access-code';
    // Constructed key-shaped value, assembled at runtime so no key-like literal sits in source.
    const fakeKey = ['sk', 'ant', 'constructed', 'x'.repeat(12)].join('-');
    const leaked = redactSecrets(
      `Code constructed-test-access-code, key ${fakeKey}, var ANTHROPIC_API_KEY.`,
    );
    assert.ok(!leaked.includes('constructed-test-access-code'));
    assert.ok(!leaked.includes('sk-ant-'));
    assert.ok(!leaked.includes('ANTHROPIC_API_KEY'));
    assert.equal(redactSecrets('A quiet home in Kauaʻi.'), 'A quiet home in Kauaʻi.');
  } finally {
    if (previous === undefined) delete process.env['PRIVILEGED_ACCESS_CODE'];
    else process.env['PRIVILEGED_ACCESS_CODE'] = previous;
  }
});
