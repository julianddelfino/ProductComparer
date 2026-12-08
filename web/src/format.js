export function formatPrice(price, currency) {
  const n = new Intl.NumberFormat('es-UY', { maximumFractionDigits: 2 }).format(price);
  return currency === 'USD' ? `U$S ${n}` : `$ ${n}`;
}

// Tipo de cambio aproximado, SOLO para ordenar productos listados en monedas distintas. Nunca se muestra.
export const USD_TO_UYU = 40;
export const comparablePrice = (p) => (p.currency === 'USD' ? p.price * USD_TO_UYU : p.price);

// order: 'relevance' (como llegan), 'asc' (menor precio primero) o 'desc'.
export function sortByPrice(products, order) {
  if (order !== 'asc' && order !== 'desc') return products;
  const dir = order === 'asc' ? 1 : -1;
  return [...products].sort((a, b) => dir * (comparablePrice(a) - comparablePrice(b)));
}
