import { HttpError } from '../http/http-error.ts';
import type { BookingRequest, Property } from '#domain';
export function validateBooking(
  body: BookingRequest,
  properties: Property[],
  now = new Date().toISOString().slice(0, 10),
) {
  const p = properties.find((p) => p.id === body.propertyId);
  if (!p) throw new HttpError(400, 'Unknown property.');
  if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.length > 100)
    throw new HttpError(400, 'Enter your full name.');
  if (
    typeof body.email !== 'string' ||
    !/^\S+@\S+\.\S+$/.test(body.email) ||
    body.email.length > 200
  )
    throw new HttpError(400, 'Enter a valid email.');
  for (const key of ['start', 'end'] as const) {
    if (
      typeof body[key] !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body[key]) ||
      new Date(body[key]).toISOString().slice(0, 10) !== body[key]
    )
      throw new HttpError(400, 'Invalid date.');
  }
  const nights = (Date.parse(body.end) - Date.parse(body.start)) / 86400000;
  if (body.start < now || nights < 1 || nights > 60)
    throw new HttpError(400, 'Choose a future stay of 1–60 nights.');
  if (!Number.isInteger(body.guests) || body.guests < 1 || body.guests > p.guests)
    throw new HttpError(400, 'Guest count exceeds property capacity.');
  return {
    property: p,
    nights,
    total: p.price * nights + 250 + Math.round(p.price * nights * 0.1496),
  };
}
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && aEnd > bStart;
}
