import { fetchText, truncate, parsePrice } from '../utils/util.js';

export const id = 'loi';
export const name = 'LOi';

export function parse(json) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  return (data.products || [])
    .map((p) => {
      const amount = parsePrice(p.price?.amount);
      return {
        title: p.title,
        image: p.images?.[0]?.url || '',
        description: truncate(p.description),
        price: amount === null ? null : Math.round(amount * 100) / 100,
        currency: p.price?.currency || 'UYU',
        store: name,
        storeId: id,
        url: p.url,
      };
    })
    .filter((p) => p.title && p.url && p.price !== null);
}

export async function search(q, opts) {
  const url = `https://loi.com.uy/api/v1/products.json?q=${encodeURIComponent(q)}&per_page=100&page=1`;
  return parse(await fetchText(url, opts));
}
