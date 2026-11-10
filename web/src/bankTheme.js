// Color y emoji por banco / medio de pago. El marco de cada tarjeta usa estos colores.
const THEMES = {
  BBVA: { color: '#1464a5', icon: '🔷' },
  OCA: { color: '#e63946', icon: '🅾️' },
  'Itaú': { color: '#f77f00', icon: '🟧' },
  Santander: { color: '#ec0000', icon: '🔴' },
  Scotiabank: { color: '#b3001b', icon: '🍁' },
  BROU: { color: '#003f88', icon: '🏛️' },
  Prex: { color: '#7b2cbf', icon: '💜' },
  HSBC: { color: '#db0011', icon: '🔻' },
  Visa: { color: '#1a1f71', icon: '💳' },
  Mastercard: { color: '#eb5e28', icon: '💳' },
  Anda: { color: '#2a9d8f', icon: '🟢' },
  Creditel: { color: '#0096c7', icon: '💠' },
  Transferencia: { color: '#06a77d', icon: '🏦' },
};
const GENERIC = { color: '#f4a261', icon: '🏷️' }; // promo sin banco identificado

export const bankTheme = (bank) => THEMES[bank] || GENERIC;

// Bancos distintos de las promos de un producto, el de mejor precio primero.
export function promoBanks(promos = []) {
  const sorted = [...promos].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  return [...new Set(sorted.map((p) => p.bank || null))];
}

// Valor CSS del marco: color sólido con un banco, degradado con varios.
export function frameBackground(promos = []) {
  const colors = promoBanks(promos).map((b) => bankTheme(b).color);
  if (colors.length === 0) return null;
  if (colors.length === 1) return `linear-gradient(${colors[0]}, ${colors[0]})`;
  return `linear-gradient(135deg, ${colors.join(', ')})`;
}
