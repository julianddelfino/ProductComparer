import * as cheerio from 'cheerio';
import { fetchText, truncate, parsePrice, absUrl, makePromo } from '../utils/util.js';

// CMS "productos" (MundoGamer, Caribe Sur, NNET): article.prod_item, HTML en windows-1252.
export function makeSme({ id, name, base }) {
  function parse(html) {
    const $ = cheerio.load(html);
    const out = [];
    $('article.prod_item').each((_, el) => {
      const $el = $(el);
      const h2a = $el.find('h2 a').first();
      const title = h2a.text().replace(/\s+/g, ' ').trim();
      const url = absUrl(h2a.attr('href') || $el.find('a[href]').first().attr('href'), base + '/');
      const img = $el.find('img').first();
      const image = absUrl(img.attr('src') || img.attr('data-src'), base + '/');
      const box = $el.find('.precio_cont .ele').first();
      const entero = box.find('.pprecio').first().text().trim();
      const deci = box.find('.pdeci').first().text().trim();
      const price = parsePrice(entero ? entero + (deci || '') : null);
      const moneda = (box.find('.pmoneda').first().text() || '').trim();
      const currency = /USD|U\$S|US\$/i.test(moneda) ? 'USD' : 'UYU';
      const esp = $el.find('.precio_especial').first();
      const espPrice = parsePrice(esp.find('.pprecio').text() + esp.find('.pdeci').text());
      const promos = esp.length && espPrice
        ? [makePromo(esp.find('.lab1').text().replace(/\*$/, ''), espPrice, currency)].filter(Boolean)
        : [];
      if (title && url && price !== null && price > 0) {
        out.push({
          promos,
          title,
          image,
          description: truncate($el.find('div.copete').text()),
          price,
          currency,
          store: name,
          storeId: id,
          url,
        });
      }
    });
    return out;
  }
  async function search(q, opts) {
    return parse(await fetchText(`${base}/productos/?secc=productos&buscar=${encodeURIComponent(q)}`, opts));
  }
  return { id, name, parse, search };
}

export const mundogamer = makeSme({ id: 'mundogamer', name: 'MundoGamer', base: 'https://www.mundogamer.com.uy' });
export const caribesur = makeSme({ id: 'caribesur', name: 'Caribe Sur', base: 'https://www.caribesurstore.uy' });
export const nnet = makeSme({ id: 'nnet', name: 'NNET', base: 'https://www.nnet.com.uy' });
