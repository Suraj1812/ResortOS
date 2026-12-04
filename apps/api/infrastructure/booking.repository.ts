import { HttpError } from '../http/http-error.ts';
import type { Redis } from '@upstash/redis';
import type { DatabaseSync } from 'node:sqlite';
import type { BookingRequest } from '#domain';
import { randomUUID } from 'node:crypto';
let sqlite: DatabaseSync | undefined;
async function localDatabase() {
  if (process.env['VERCEL']) throw new Error('Persistent Redis storage is required on Vercel.');
  if (!sqlite) {
    const { DatabaseSync } = await import('node:sqlite');
    const { mkdirSync } = await import('node:fs');
    mkdirSync('data', { recursive: true });
    sqlite = new DatabaseSync('data/resortos.sqlite');
    sqlite.exec(
      'PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,property_id TEXT,start TEXT,end TEXT,guests INTEGER,name TEXT,email TEXT,total INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);CREATE INDEX IF NOT EXISTS booking_dates ON bookings(property_id,start,end);',
    );
  }
  return sqlite;
}
export const RESERVE_STAY_LUA = `
local existing=redis.call('LRANGE',KEYS[1],0,-1)
for _,raw in ipairs(existing) do local b=cjson.decode(raw);if b.start<ARGV[2] and b['end']>ARGV[1] then return 0 end end
if #existing>=1000 then return -1 end
redis.call('LPUSH',KEYS[1],ARGV[3]);redis.call('LPUSH',KEYS[2],ARGV[3]);redis.call('LTRIM',KEYS[2],0,99);return 1`;
export async function listAvailability(redis: Redis | null, propertyId: string) {
  if (redis) {
    const rows = await redis.lrange('resortos:bookings:' + propertyId, 0, -1);
    return rows.map((raw) => {
      const row = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return { start: row.start, end: row.end };
    });
  }
  const db = await localDatabase();
  return db.prepare('SELECT start,end FROM bookings WHERE property_id=?').all(propertyId);
}
export async function listBookings(redis: Redis | null) {
  if (redis) return redis.lrange('resortos:bookings:recent', 0, 99);
  const db = await localDatabase();
  return db.prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 100').all();
}
export async function saveBooking(redis: Redis | null, request: BookingRequest, total: number) {
  const id = 'RS-' + randomUUID().toUpperCase();
  if (redis) {
    const result = await redis.eval(
      RESERVE_STAY_LUA,
      ['resortos:bookings:' + request.propertyId, 'resortos:bookings:recent'],
      [
        request.start,
        request.end,
        JSON.stringify({
          id,
          total,
          propertyId: request.propertyId,
          start: request.start,
          end: request.end,
          guests: request.guests,
        }),
      ],
    );
    if (Number(result) !== 1)
      throw new HttpError(
        409,
        Number(result) === 0
          ? 'These dates have just been reserved. Please choose another stay.'
          : 'This home can’t take more reservations right now.',
      );
    return { id, total, demo: true };
  }
  const db = await localDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const conflict = db
      .prepare('SELECT id FROM bookings WHERE property_id=? AND start < ? AND end > ?')
      .get(request.propertyId, request.end, request.start);
    if (conflict)
      throw new HttpError(409, 'These dates have just been reserved. Please choose another stay.');
    db.prepare(
      'INSERT INTO bookings(id,property_id,start,end,guests,name,email,total) VALUES(?,?,?,?,?,?,?,?)',
    ).run(
      id,
      request.propertyId,
      request.start,
      request.end,
      request.guests,
      request.name,
      request.email,
      total,
    );
    db.exec('COMMIT');
    return { id, total, demo: true };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
