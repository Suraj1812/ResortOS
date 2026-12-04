import { HttpError } from '../http/http-error.ts';
import type { Redis } from '@upstash/redis';
import type { Request } from 'express';
interface DemoSession {
  role: string;
  expires: number;
}
import { randomUUID } from 'node:crypto';
const localSessions = new Map<string, DemoSession>();
export async function createSession(redis: Redis | null, role: string) {
  const id = randomUUID();
  const session = { role, expires: Date.now() + 3600000 };
  if (redis) await redis.set('resortos:session:' + id, session, { ex: 3600 });
  else {
    if (process.env['VERCEL'])
      throw new HttpError(503, 'Persistent session storage is not configured.');
    for (const [key, value] of localSessions)
      if (value.expires < Date.now()) localSessions.delete(key);
    localSessions.set(id, session);
  }
  return id;
}
export async function getSession(redis: Redis | null, id: string | undefined) {
  if (!id) return null;
  const session = redis
    ? await redis.get<DemoSession>('resortos:session:' + id)
    : localSessions.get(id);
  return session && session.expires > Date.now() ? session : null;
}
export async function deleteSession(redis: Redis | null, id: string | undefined) {
  if (!id) return;
  if (redis) await redis.del('resortos:session:' + id);
  else localSessions.delete(id);
}
export function sessionId(request: Request) {
  return request.headers.cookie?.match(/(?:^|;\s*)resortos_session=([a-f0-9-]{36})(?:;|$)/)?.[1];
}
