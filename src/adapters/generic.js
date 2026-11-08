import * as cheerio from 'cheerio';
import { fetchText, truncate, parsePrice, absUrl } from '../utils/util.js';
import { makeWoo } from './woo.js';
import { makeFucsia } from './fucsia.js';
import { makeSme } from './sme.js';
import { makeShopify } from './covercompany.js';

// ---------- Extractor genérico: JSON-LD (schema.org Product / ItemList) ----------
function* walk(node) {
  if (Array.isArray(node)) { for (const n of node) yield* walk(n); return; }
  if (!node || typeof node !== 'object') return;
  yield node;
  for (const k of ['@graph', 'itemListElement', 'item', 'mainEntity']) if (node[k]) yield* walk(node[k]);
}
const asArray = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);

export function parseJsonLd(html, { base, id, name }) {
  const $ = cheerio.load(html);
  const out = [];
  const seen = new Set();
  $('script[type="application/ld+json"]').each((_, el) => {
    let data;
    try { data = JSON.parse($(el).contents().text()); } catch { return; }
    for (const n of walk(data)) {
      if (!asArray(n['@type']).includes('Product')) continue;
      const offer = asArray(n.offers).flatMap((o) => (o?.offers ? asArray(o.offers) : [o]))[0] || {};
      const price = parsePrice(offer.price ?? offer.lowPrice);
      const url = absUrl(n.url || offer.url, base);
      const image = absUrl(asArray(n.image).map((i) => (typeof i === 'string' ? i : i?.url))[0], base);
      if (!n.name || !url || !price || seen.has(url)) continue;
      seen.add(url);
      out.push({
        title: String(n.name).trim(),
        image,
        description: truncate(cheerio.load(`<div>${n.description || ''}</div>`)('div').text()),
        price,
        currency: offer.priceCurrency === 'USD' ? 'USD' : 'UYU',
        store: name,
        storeId: id,
        url,
      });
    }
  });
  return out;
}

const SEARCH_PATHS = ['/search?q=', '/?s=', '/catalogsearch/result/?q=', '/buscar?q=', '/busqueda?q='];

// ---------- Detección automática de plataforma por dominio ----------
export function makeAuto({ id, name, base }) {
  let delegate = null;

  const candidates = [
    { kind: 'woo', make: () => makeWoo({ id, name, base }), probe: `${base}/wp-json/wc/store/v1/products?per_page=1`, ok: (t) => t.trim().startsWith('[') },
    { kind: 'fucsia', make: () => makeFucsia({ id, name, base }), probe: `${base}/catalogo?q=a`, ok: (t) => t.includes('catalogoProductos') },
    { kind: 'sme', make: () => makeSme({ id, name, base }), probe: `${base}/productos/?secc=productos&buscar=a`, ok: (t) => t.includes('prod_item') },
    { kind: 'shopify', make: () => makeShopify({ id, name, base, currency: 'UYU' }), probe: `${base}/search/suggest.json?q=a&resources%5Btype%5D=product`, ok: (t) => t.includes('"resources"') },
  ];

  async function detect(opts) {
    for (const c of candidates) {
      try {
        if (c.ok(await fetchText(c.probe, opts))) return c.make();
      } catch { /* siguiente plataforma */ }
    }
    return null;
  }

  async function search(q, opts) {
    if (!delegate) delegate = (await detect(opts)) || false;
    if (delegate) return delegate.search(q, opts);
    for (const p of SEARCH_PATHS) {
      try {
        const items = parseJsonLd(await fetchText(`${base}${p}${encodeURIComponent(q)}`, opts), { base, id, name });
        if (items.length) return items;
      } catch { /* siguiente ruta */ }
    }
    return [];
  }
  return { id, name, search };
}
