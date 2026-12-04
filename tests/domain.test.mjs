import test from 'node:test';
import assert from 'node:assert/strict';
import { PROPERTIES, operationsReservation, quote } from '../libs/domain/src/index.ts';
import { validateBooking, overlaps } from '../apps/api/booking/booking.validation.ts';
import { readFileSync } from 'node:fs';
const valid = {
  propertyId: PROPERTIES[0].id,
  start: '2027-04-03',
  end: '2027-04-08',
  guests: 4,
  name: 'Test Guest',
  email: 'test@example.com',
};
test('reservation status is derived from real stay dates', () => {
  const booking = {
    id: 'RS-1',
    propertyId: PROPERTIES[0].id,
    start: '2027-04-03',
    end: '2027-04-08',
    guests: 2,
    total: 5000,
  };
  assert.equal(operationsReservation(booking, '2027-04-01').status, 'Upcoming');
  assert.equal(operationsReservation(booking, '2027-04-03').status, 'In stay');
  assert.equal(operationsReservation(booking, '2027-04-08').status, 'Completed');
  const row = operationsReservation(booking, '2027-04-01');
  assert.equal(row.nights, 5);
  assert.equal(row.property, PROPERTIES[0].name);
  assert.equal(row.checkOut, '2027-04-08');
});
test('quotes calculate per-night tax once and reject reversed dates', () => {
  assert.deepEqual(quote(1000, '2027-01-01', '2027-01-04'), {
    nights: 3,
    subtotal: 3000,
    cleaning: 250,
    taxes: 449,
    total: 3699,
  });
  assert.throws(() => quote(1000, '2027-01-04', '2027-01-01'));
  assert.throws(() => quote(1000, '', ''));
});
test('booking validation rejects invalid input, rollover dates, past dates and capacity violations', () => {
  assert.equal(validateBooking(valid, PROPERTIES).nights, 5);
  for (const patch of [
    { guests: 99 },
    { guests: 1.5 },
    { name: 'x' },
    { email: 'bad' },
    { start: '2027-02-30' },
    { start: '2020-01-01' },
    { end: valid.start },
    { propertyId: 'unknown' },
  ])
    assert.throws(() => validateBooking({ ...valid, ...patch }, PROPERTIES));
});
test('overlap uses half-open ranges: adjacent stays are legal', () => {
  assert.equal(overlaps('2027-01-01', '2027-01-05', '2027-01-05', '2027-01-08'), false);
  assert.equal(overlaps('2027-01-01', '2027-01-06', '2027-01-05', '2027-01-08'), true);
  assert.equal(overlaps('2027-01-02', '2027-01-04', '2027-01-01', '2027-01-08'), true);
});
test('regression: BootstrapContext is imported from platform-browser', () => {
  const source = readFileSync('apps/resortos/src/main.server.ts', 'utf8');
  assert.match(source, /bootstrapApplication, BootstrapContext.*@angular\/platform-browser/);
  assert.doesNotMatch(source, /mergeApplicationConfig, BootstrapContext/);
});
test('all property identities are unique and geography has valid coordinates', () => {
  assert.equal(new Set(PROPERTIES.map((p) => p.id)).size, PROPERTIES.length);
  for (const p of PROPERTIES) {
    assert.ok(p.lat > 19 && p.lat < 23);
    assert.ok(p.lng > -160 && p.lng < -155);
    assert.ok(p.guests >= p.bedrooms);
  }
});
test('regression: destination choices preserve an explicit Maui option', () => {
  assert.match(
    readFileSync('libs/guest/src/discovery/discovery-page.component.html', 'utf8'),
    /<option>Maui<\/option>/,
  );
});
