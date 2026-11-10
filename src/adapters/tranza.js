import * as cheerio from 'cheerio';
import { fetchText, truncate, parsePrice, absUrl, makePromo } from '../utils/util.js';

// Plataforma nopCommerce (Tranza, Banifox): /search?q= con div.product-item
export function makeNop({ id, name, base }) {
  function parse(html) {
    const $ = cheerio.load(html);
    const out = [];
    $('div.product-item[data-productid]').each((_, el) => {
      const $el = $(el);
      const a = $el.find('h2.product-title a').first();
      const title = a.text().trim();
      const url = absUrl(a.attr('href'), base);
      const img = $el.find('img').first();
      const image = absUrl(img.attr('data-lazyloadsrc') || img.attr('src'), base);
      const priceText = $el.find('span.price.actual-price').first().text();
      const price = parsePrice(priceText);
      const currency = /U\$S|USD|US\$/i.test(priceText) ? 'USD' : 'UYU';
      const transfer = parsePrice($el.find('.price-brou--text').first().text());
      const promos = transfer ? [makePromo('Precio por transferencia', transfer, currency)] : [];
      if (title && url && price !== null && price > 0) {
        out.push({ promos, title, image, description: truncate($el.find('div.description').text()), price, currency, store: name, storeId: id, url });
      }
    });
    return out;
  }
  const search = async (q, opts) => parse(await fetchText(`${base}/search?q=${encodeURIComponent(q)}`, opts));
  return { id, name, parse, search };
}

export const tranza = makeNop({ id: 'tranza', name: 'Tranza', base: 'https://www.tranza.com' });
export const banifox = makeNop({ id: 'banifox', name: 'Banifox', base: 'https://www.banifox.com' });
export const { id, name, parse, search } = tranza;
