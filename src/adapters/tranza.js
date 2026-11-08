import * as cheerio from 'cheerio';
import { fetchText, truncate, parsePrice, absUrl, makePromo } from '../utils/util.js';

export const id = 'tranza';
export const name = 'Tranza';
const BASE = 'https://www.tranza.com';

export function parse(html) {
  const $ = cheerio.load(html);
  const out = [];
  $('div.product-item[data-productid]').each((_, el) => {
    const $el = $(el);
    const a = $el.find('h2.product-title a').first();
    const title = a.text().trim();
    const url = absUrl(a.attr('href'), BASE);
    const img = $el.find('img').first();
    const image = absUrl(img.attr('data-lazyloadsrc') || img.attr('src'), BASE);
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

export async function search(q, opts) {
  return parse(await fetchText(`${BASE}/search?q=${encodeURIComponent(q)}`, opts));
}
