export function formatPrice(price, currency) {
  const n = new Intl.NumberFormat('es-UY', { maximumFractionDigits: 2 }).format(price);
  return currency === 'USD' ? `U$S ${n}` : `$ ${n}`;
}
