import type { Redis } from '@upstash/redis';
export const SPENDING_CUTOFF = 3_500_000;
export const MAX_OUTPUT_TOKENS = 512;
export const MAX_INPUT_TOKENS = 3000;
export const MODEL = 'claude-haiku-4-5-20251001';
export function usageMicrodollars(inputTokens: number, outputTokens: number) {
  if (![inputTokens, outputTokens].every((value) => Number.isInteger(value) && value >= 0))
    throw new Error('Invalid token usage');
  return inputTokens + outputTokens * 5;
}
export function reservationMicrodollars(inputTokens: number) {
  if (inputTokens > MAX_INPUT_TOKENS) throw new Error('The request exceeds the input token limit.');
  return usageMicrodollars(inputTokens + 128, MAX_OUTPUT_TOKENS) * 2;
}
export function budgetKey(): string {
  return 'resortos:ai:budget:lifetime:v1';
}
export const RESERVE_BUDGET_LUA = `
local spent=tonumber(redis.call('HGET',KEYS[1],'spent') or '0')
local reserved=tonumber(redis.call('HGET',KEYS[1],'reserved') or '0')
local amount=tonumber(ARGV[2])
if redis.call('HEXISTS',KEYS[1],ARGV[1]) == 1 then return 0 end
if spent+reserved+amount>tonumber(ARGV[3]) then return 0 end
redis.call('HINCRBY',KEYS[1],'reserved',amount)
redis.call('HSET',KEYS[1],ARGV[1],amount)
return 1`;
export const SETTLE_BUDGET_LUA = `
local amount=tonumber(redis.call('HGET',KEYS[1],ARGV[1]) or '0')
if amount==0 then return 0 end
redis.call('HINCRBY',KEYS[1],'reserved',-amount)
redis.call('HINCRBY',KEYS[1],'spent',tonumber(ARGV[2]))
redis.call('HDEL',KEYS[1],ARGV[1])
return 1`;
export async function readBudget(redis: Redis) {
  const [spent, reserved] = await redis
    .hmget(budgetKey(), 'spent', 'reserved')
    .then((values) => [Number(values?.['spent'] || 0), Number(values?.['reserved'] || 0)]);
  return {
    spentUsd: spent / 1_000_000,
    reservedUsd: reserved / 1_000_000,
    cutoffUsd: 3.5,
    totalBudgetUsd: 4,
    safetyBufferUsd: 0.5,
    remainingUsd: Math.max(0, SPENDING_CUTOFF - spent - reserved) / 1_000_000,
  };
}
