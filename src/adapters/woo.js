import * as cheerio from 'cheerio';
import { fetchText, truncate } from '../utils/util.js';

const text = (html) => cheerio.load(`<div>${html || ''}</div>`)('div').text();

// WooCommerce Store API pública: /wp-json/wc/store/v1/products
export function makeWoo({ id, name, base }) {
  function parse(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    if (!Array.isArray(data)) return [];
    const out = [];
    for (const p of data) {
      if (p.type === 'composite') continue; // precio no confiable
      const minor = Number(p.prices?.currency_minor_unit ?? 2);
      const raw = Number(p.prices?.price);
      const price = Number.isFinite(raw) && raw > 0 ? raw / 10 ** minor : null;
      const title = text(p.name).trim();
      if (!title || !p.permalink || price === null) continue;
      out.push({
        title,
        image: p.images?.[0]?.src || '',
        description: truncate(text(p.short_description) || text(p.description)),
        price,
        currency: p.prices?.currency_code === 'UYU' ? 'UYU' : 'USD',
        store: name,
        storeId: id,
        url: p.permalink,
      });
    }
    return out;
  }

  async function search(q, opts) {
    return parse(await fetchText(`${base}/wp-json/wc/store/v1/products?search=${encodeURIComponent(q)}&per_page=40`, opts));
  }
  return { id, name, parse, search };
}

export const magatec = makeWoo({ id: 'magatec', name: 'Magatec', base: 'https://magatec.com.uy' });
export const tecsys = makeWoo({ id: 'tecsys', name: 'Tecsys', base: 'https://tecsys.com.uy' });
export const digitalworld = makeWoo({ id: 'digitalworld', name: 'Digital World', base: 'https://digitalworld.com.uy' });
export const tiendazero = makeWoo({ id: 'tiendazero', name: 'Tienda Zero', base: 'https://tiendazero.com.uy' });
