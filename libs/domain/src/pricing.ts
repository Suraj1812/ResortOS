export function quote(price: number, start: string, end: string) {
  const nights = Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
  if (!Number.isFinite(nights) || nights < 1 || nights > 60)
    throw new Error('Choose a stay between 1 and 60 nights.');
  return {
    nights,
    subtotal: price * nights,
    cleaning: 250,
    taxes: Math.round(price * nights * 0.1496),
    total: price * nights + 250 + Math.round(price * nights * 0.1496),
  };
}
