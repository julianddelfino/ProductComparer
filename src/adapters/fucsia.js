import * as cheerio from 'cheerio';
import { fetchText, truncate, parsePrice, absUrl, makePromo } from '../utils/util.js';

// Plataforma "Fucsia": la usan ZonaTecno y Electroventas (mismo HTML).
export function makeFucsia({ id, name, base }) {
  function parse(html) {
    const $ = cheerio.load(html);
    const out = [];
    $('#catalogoProductos > div.it').each((_, el) => {
      const $el = $(el);
      const a = $el.find('a.tit').first();
      const title = a.find('h3').text().trim() || a.attr('title') || '';
      const url = absUrl($el.find('a.img').attr('href') || a.attr('href'), base);
      // Dentro de a.img también hay cocardas ("Últimos días", "Envío gratis") e íconos: se elige la foto del catálogo.
      const imgs = $el.find('a.img img').toArray().map((i) => $(i).attr('src') || $(i).attr('data-src')).filter(Boolean);
      const image = absUrl(imgs.find((s) => s.includes('/catalogo/')) || imgs.find((s) => !/grupoproductos|iconos/.test(s)) || imgs[0], base);
      const venta = $el.find('.precios strong.precio.venta').first();
      const price = parsePrice(venta.find('.monto').text());
      const sim = venta.find('.sim').text();
      const currency = /USD|U\$S|US\$/i.test(sim) ? 'USD' : 'UYU';
      const promos = [];
      $el.find('.descuentosMDP > div').each((_, d) => {
        const $d = $(d);
        const sim = $d.find('.precio .sim').text();
        const promo = makePromo(
          $d.find('span.img').attr('title'),
          parsePrice($d.find('.precio .monto').text()),
          /USD|U\$S|US\$/i.test(sim) ? 'USD' : 'UYU',
        );
        if (promo) promos.push(promo);
      });
      if (title && url && price !== null) {
        out.push({
          promos,
          title,
          image,
          description: truncate($el.find('.desc, .descripcion').text()),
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
    return parse(await fetchText(`${base}/catalogo?q=${encodeURIComponent(q)}`, opts));
  }

  return { id, name, parse, search };
}

export const zonatecno = makeFucsia({
  id: 'zonatecno',
  name: 'ZonaTecno',
  base: 'https://www.zonatecno.com.uy',
});
export const electroventas = makeFucsia({
  id: 'electroventas',
  name: 'Electroventas',
  base: 'https://electroventas.com.uy',
});
