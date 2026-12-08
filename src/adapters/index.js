import * as loi from './loi.js';
import { tranza, banifox } from './tranza.js';
import { zonatecno, electroventas, makeFucsia } from './fucsia.js';
import { magatec, tecsys, digitalworld, tiendazero, tyt, makeWoo } from './woo.js';
import { mundogamer, caribesur, nnet, makeSme } from './sme.js';
import { covercompany, makeShopify } from './covercompany.js';
import { makeAuto } from './generic.js';

// Cada tienda pertenece a una sección (categoría). Todas verificadas con muestras reales.
export const CATEGORIES = { tecnologia: 'Tecnología', muebles: 'Muebles' };

const tecnologia = [
  loi, zonatecno, electroventas, magatec, tecsys, digitalworld, tiendazero,
  mundogamer, caribesur, nnet, tranza, covercompany, banifox,
  // Tiendas de componentes de PC
  makeWoo({ id: 'thot', name: 'Thot Computación', base: 'https://thotcomputacion.com.uy' }),
  makeWoo({ id: 'laaca', name: 'Laaca', base: 'https://laaca.com.uy' }),
  makeSme({ id: 'pccompu', name: 'PCCompu', base: 'https://www.pccompu.com.uy' }),
  makeSme({ id: 'digitaloutlet', name: 'Digital Outlet', base: 'https://www.digitaloutlet.com.uy' }),
  // Electrodomésticos y celulares
  tyt,
  makeFucsia({ id: 'nstore', name: 'nStore', base: 'https://www.nstore.com.uy' }),
  makeFucsia({ id: 'aiwa', name: 'Aiwa', base: 'https://www.aiwa.com.uy' }),
  makeFucsia({ id: 'zonalaptop', name: 'ZonaLaptop', base: 'https://zonalaptop.com.uy' }),
  makeFucsia({ id: 'amvstore', name: 'AMV Store', base: 'https://amvstore.com.uy' }),
  makeFucsia({ id: 'cellularcenter', name: 'Cellular Center', base: 'https://www.cellularcenter.com.uy' }),
];

const muebles = [
  makeFucsia({ id: 'divino', name: 'Divino', base: 'https://www.divino.com.uy' }),
  makeFucsia({ id: 'compramas', name: 'CompraMás', base: 'https://www.compramas.com.uy' }),
  makeFucsia({ id: 'samic', name: 'SAMIC', base: 'https://www.samic.com.uy' }),
  makeFucsia({ id: 'mulata', name: 'Mulata', base: 'https://mulata.com.uy' }),
  makeWoo({ id: 'casabrava', name: 'Casa Brava', base: 'https://casabrava.com.uy' }),
  makeWoo({ id: 'mobili', name: 'Mobili', base: 'https://mobili.com.uy' }),
];

const withCategory = (list, category) => list.map((a) => ({ ...a, category }));
const builtin = [...withCategory(tecnologia, 'tecnologia'), ...withCategory(muebles, 'muebles')];

const factories = { woo: makeWoo, fucsia: makeFucsia, sme: makeSme, shopify: makeShopify, auto: makeAuto };

// Para sumar una tienda cualquiera: { domain: 'mitienda.com.uy', platform?: 'auto' | 'woo' | 'fucsia' | 'sme' | 'shopify', name?, category? }
// Con platform 'auto' (por defecto) el sistema detecta la plataforma o lee los datos estructurados (JSON-LD) del buscador.
export function buildAdapters(extra = []) {
  const extras = extra.map(({ domain, platform = 'auto', name, category = 'tecnologia', ...rest }) => {
    const id = domain.replace(/^www\./, '').split('.')[0];
    const base = `https://${domain}`;
    return { ...factories[platform]({ id, name: name || id, base, ...rest }), category };
  });
  return [...builtin, ...extras];
}

export const adapters = buildAdapters();
