import { Redis } from '@upstash/redis';
let client: Redis | undefined;
export function getRedis() {
  if (process.env['RESORTOS_TEST_MODE'] === '1') return null;
  if (!process.env['UPSTASH_REDIS_REST_URL'] || !process.env['UPSTASH_REDIS_REST_TOKEN'])
    return null;
  client ??= Redis.fromEnv();
  return client;
}
