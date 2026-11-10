import * as loi from './loi.js';
import { tranza, banifox } from './tranza.js';
import { zonatecno, electroventas, makeFucsia } from './fucsia.js';
import { magatec, tecsys, digitalworld, tiendazero, makeWoo } from './woo.js';
import { mundogamer, caribesur, nnet, makeSme } from './sme.js';
import { covercompany, makeShopify } from './covercompany.js';
import { makeAuto } from './generic.js';

// Tiendas con adaptador a medida (verificadas con muestras reales).
const builtin = [
  loi, zonatecno, electroventas, magatec, tecsys, digitalworld, tiendazero,
  mundogamer, caribesur, nnet, tranza, covercompany, banifox,
  // Tiendas de componentes de PC
  makeWoo({ id: 'thot', name: 'Thot Computación', base: 'https://thotcomputacion.com.uy' }),
  makeWoo({ id: 'laaca', name: 'Laaca', base: 'https://laaca.com.uy' }),
  makeSme({ id: 'pccompu', name: 'PCCompu', base: 'https://www.pccompu.com.uy' }),
  makeFucsia({ id: 'zonalaptop', name: 'ZonaLaptop', base: 'https://zonalaptop.com.uy' }),
  makeFucsia({ id: 'amvstore', name: 'AMV Store', base: 'https://amvstore.com.uy' }),
  makeFucsia({ id: 'cellularcenter', name: 'Cellular Center', base: 'https://www.cellularcenter.com.uy' }),
];

const factories = { woo: makeWoo, fucsia: makeFucsia, sme: makeSme, shopify: makeShopify, auto: makeAuto };

// Para sumar una tienda cualquiera: { domain: 'mitienda.com.uy', platform?: 'auto' | 'woo' | 'fucsia' | 'sme' | 'shopify', name? }
// Con platform 'auto' (por defecto) el sistema detecta la plataforma o lee los datos estructurados (JSON-LD) del buscador.
export function buildAdapters(extra = []) {
  const extras = extra.map(({ domain, platform = 'auto', name, ...rest }) => {
    const id = domain.replace(/^www\./, '').split('.')[0];
    const base = `https://${domain}`;
    return factories[platform]({ id, name: name || id, base, ...rest });
  });
  return [...builtin, ...extras];
}

export const adapters = buildAdapters();
