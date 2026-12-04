import type { Redis } from '@upstash/redis';
import { Router } from 'express';
import { z } from 'zod';
import { PROPERTIES } from '#domain';
import { validateBooking } from '../booking/booking.validation.ts';
import {
  listAvailability,
  saveBooking,
  listBookings,
} from '../infrastructure/booking.repository.ts';
import { getSession, sessionId } from '../infrastructure/session.repository.ts';
const bookingSchema = z
  .object({
    propertyId: z.string().max(80),
    start: z.iso.date(),
    end: z.iso.date(),
    guests: z.number().int().min(1).max(20),
    name: z.string().trim().min(2).max(100),
    email: z.email().max(200),
  })
  .strict();
const localRate = new Map<string, { count: number; expires: number }>();
export function bookingRoutes(redis: Redis | null) {
  const router = Router();
  router.get('/availability/:id', async (request, response) => {
    if (!PROPERTIES.some((p) => p.id === request.params.id))
      return response.status(404).json({ error: 'Unknown property.' });
    return response.json(await listAvailability(redis, request.params.id));
  });
  router.post('/bookings', async (request, response) => {
    const key = `resortos:booking-rate:${request.ip}:${Math.floor(Date.now() / 60000)}`;
    let count;
    if (redis)
      count = await redis.eval(
        "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],120) end;return n",
        [key],
        [],
      );
    else {
      for (const [k, v] of localRate) if (v.expires < Date.now()) localRate.delete(k);
      const bucket = localRate.get(key) || { count: 0, expires: Date.now() + 120000 };
      bucket.count++;
      localRate.set(key, bucket);
      count = bucket.count;
    }
    if (Number(count) > 20)
      return response.status(429).json({ error: 'Please wait a minute before trying again.' });
    const input = bookingSchema.parse(request.body);
    const { total } = validateBooking(input, PROPERTIES);
    return response.status(201).json(await saveBooking(redis, input, total));
  });
  router.get('/private/bookings', async (request, response) => {
    const session = await getSession(redis, sessionId(request));
    if (!session || !['owner', 'admin'].includes(session.role))
      return response.status(403).json({ error: 'Owner or admin session required.' });
    const records = await listBookings(redis);
    return response.json(
      records.map((raw) => {
        const row = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return {
          id: row.id,
          propertyId: row.propertyId || row.property_id,
          start: row.start,
          end: row.end,
          guests: row.guests,
          total: row.total,
        };
      }),
    );
  });
  return router;
}
