import { Redis } from '@upstash/redis';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { RESERVE_BUDGET_LUA, SETTLE_BUDGET_LUA, SPENDING_CUTOFF } from '../apps/api/ai/budget.ts';
import { RESERVE_STAY_LUA } from '../apps/api/infrastructure/booking.repository.ts';
const redis = Redis.fromEnv();
const prefix = 'resortos:verification:' + randomUUID();
const keys = {
  budget: prefix + ':budget',
  bookings: prefix + ':bookings',
  recent: prefix + ':recent',
  cache: prefix + ':cache',
};
try {
  assert.equal(await redis.ping(), 'PONG');
  await redis.hset(keys.budget, { spent: SPENDING_CUTOFF - 1000, reserved: 0 });
  assert.equal(
    Number(await redis.eval(RESERVE_BUDGET_LUA, [keys.budget], ['first', 1000, SPENDING_CUTOFF])),
    1,
  );
  const blocked = await Promise.all(
    ['second', 'third'].map((id) =>
      redis.eval(RESERVE_BUDGET_LUA, [keys.budget], [id, 1, SPENDING_CUTOFF]),
    ),
  );
  assert.deepEqual(blocked.map(Number), [0, 0]);
  assert.equal(Number(await redis.eval(SETTLE_BUDGET_LUA, [keys.budget], ['first', 600])), 1);
  assert.equal(Number(await redis.eval(SETTLE_BUDGET_LUA, [keys.budget], ['first', 600])), 0);
  const race = await Promise.all(
    ['fourth', 'fifth'].map((id) =>
      redis.eval(RESERVE_BUDGET_LUA, [keys.budget], [id, 300, SPENDING_CUTOFF]),
    ),
  );
  assert.equal(
    race.map(Number).reduce((a, b) => a + b, 0),
    1,
  );
  assert.equal(await redis.ttl(keys.budget), -1);
  const booking = { id: 'verification-only', start: '2045-01-01', end: '2045-01-05' };
  const bookings = await Promise.all(
    [1, 2].map(() =>
      redis.eval(
        RESERVE_STAY_LUA,
        [keys.bookings, keys.recent],
        [booking.start, booking.end, JSON.stringify(booking)],
      ),
    ),
  );
  assert.deepEqual(bookings.map(Number).sort(), [0, 1]);
  assert.equal(
    Number(
      await redis.eval(
        RESERVE_STAY_LUA,
        [keys.bookings, keys.recent],
        [
          '2045-01-05',
          '2045-01-07',
          JSON.stringify({ ...booking, start: '2045-01-05', end: '2045-01-07' }),
        ],
      ),
    ),
    1,
  );
  await redis.set(keys.cache, { kind: 'verification-fixture' }, { ex: 60 });
  assert.deepEqual(await redis.get(keys.cache), { kind: 'verification-fixture' });
  const evidence = {
    verifiedAt: new Date().toISOString(),
    source: 'live Upstash Redis',
    ping: 'PONG',
    atomicBudgetCutoff: 'passed',
    concurrentReservationRace: 'passed',
    idempotentSettlement: 'passed',
    budgetScriptHasNoExpiry: 'passed',
    overlappingBookings: 'passed',
    adjacentBookings: 'passed',
    responseCacheRoundTrip: 'passed',
    scope:
      'Isolated verification keys only. The lifetime application ledger is never modified or reset.',
  };
  writeFileSync('docs/evidence/redis.json', JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} finally {
  await redis.del(...Object.values(keys));
}
