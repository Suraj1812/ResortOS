import type { OperationsBooking, Reservation, ReservationStatus } from './models.ts';
import { PROPERTIES } from './properties.ts';
export function reservationStatus(start: string, end: string, today: string): ReservationStatus {
  if (today < start) return 'Upcoming';
  if (today < end) return 'In stay';
  return 'Completed';
}
export function operationsReservation(
  booking: OperationsBooking,
  today = new Date().toISOString().slice(0, 10),
): Reservation {
  return {
    id: booking.id,
    propertyId: booking.propertyId,
    property:
      PROPERTIES.find((property) => property.id === booking.propertyId)?.name ||
      'Unavailable property',
    checkIn: booking.start,
    checkOut: booking.end,
    nights: Math.round((Date.parse(booking.end) - Date.parse(booking.start)) / 86400000),
    guests: booking.guests,
    total: booking.total,
    status: reservationStatus(booking.start, booking.end, today),
  };
}
