import * as cheerio from 'cheerio';
import { fetchText, truncate, parsePrice, absUrl } from '../utils/util.js';

// Shopify "predictive search" (suggest.json). Sin paginación, máx. 10 productos.
export function makeShopify({ id, name, base, currency = 'UYU' }) {
  function parse(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    const products = data?.resources?.results?.products || [];
    return products
      .map((p) => ({
        title: p.title,
        image: absUrl(p.image, base),
        description: truncate(
          cheerio.load(`<div>${p.body || ''}</div>`)('div').text() || [p.vendor, p.type].filter(Boolean).join(' · '),
        ),
        price: parsePrice(p.price),
        currency,
        store: name,
        storeId: id,
        url: absUrl(p.url, base).split('?')[0],
      }))
      .filter((p) => p.title && p.url && p.price > 0);
  }

  async function search(q, opts) {
    const url = `${base}/search/suggest.json?q=${encodeURIComponent(q)}&resources%5Btype%5D=product&resources%5Blimit%5D=10`;
    return parse(await fetchText(url, opts));
  }
  return { id, name, parse, search };
}

export const covercompany = makeShopify({ id: 'covercompany', name: 'Cover Company', base: 'https://covercompany.com.uy' });
