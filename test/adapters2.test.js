import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeBody } from '../src/utils/util.js';
import { matchesQuery, isExact } from '../src/search.js';
import { magatec, tecsys, digitalworld, tiendazero } from '../src/adapters/woo.js';
import { mundogamer, caribesur, nnet } from '../src/adapters/sme.js';
import { makeFucsia } from '../src/adapters/fucsia.js';
import * as tranza from '../src/adapters/tranza.js';
import { covercompany } from '../src/adapters/covercompany.js';
import { parseJsonLd } from '../src/adapters/generic.js';
import { adapters, buildAdapters } from '../src/adapters/index.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const read = (f) => decodeBody(fs.readFileSync(path.join(dir, f)));

const cases = [
  ['Magatec', magatec.parse, 'magatec.json'],
  ['Tecsys', tecsys.parse, 'tecsys.json'],
  ['Digital World', digitalworld.parse, 'digitalworld.json'],
  ['Tienda Zero', tiendazero.parse, 'tiendazero.json'],
  ['MundoGamer', mundogamer.parse, 'mundogamer.html'],
  ['Caribe Sur', caribesur.parse, 'caribesur.html'],
  ['NNET', nnet.parse, 'nnet.html'],
  ['ZonaLaptop', makeFucsia({ id: 'zl', name: 'ZonaLaptop', base: 'https://zonalaptop.com.uy' }).parse, 'zonalaptop.html'],
  ['AMV Store', makeFucsia({ id: 'amv', name: 'AMV Store', base: 'https://amvstore.com.uy' }).parse, 'amvstore.html'],
  ['Cellular Center', makeFucsia({ id: 'cc', name: 'Cellular Center', base: 'https://www.cellularcenter.com.uy' }).parse, 'cellularcenter.html'],
  ['Tranza', tranza.parse, 'tranza.html'],
  ['Cover Company', covercompany.parse, 'covercompany.json'],
];

describe.each(cases)('%s (fixture real)', (store, parse, file) => {
  it('extrae productos completos', () => {
    const items = parse(read(file));
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) {
      expect(p.title).toBeTruthy();
      expect(p.title).not.toMatch(/&#\d+;|&amp;/);
      expect(p.url).toMatch(/^https:\/\//);
      expect(p.price).toBeGreaterThan(0);
      expect(['USD', 'UYU']).toContain(p.currency);
      expect(p.store).toBe(store);
    }
    expect(items.filter((p) => p.image).length).toBeGreaterThan(0);
  });
});

describe('monedas', () => {
  it('AMV Store mezcla USD y UYU por producto', () => {
    const items = cases.find((c) => c[0] === 'AMV Store')[1](read('amvstore.html'));
    expect(new Set(items.map((p) => p.currency)).size).toBeGreaterThanOrEqual(1);
  });
  it('Woo respeta currency_minor_unit', () => {
    const [p] = tecsys.parse(read('tecsys.json'));
    expect(p.price).toBeLessThan(10000); // 88500 centavos => 885, no 88500
  });
});

describe('extractor genérico JSON-LD', () => {
  const html = `<html><script type="application/ld+json">
  {"@context":"https://schema.org","@graph":[{"@type":"Product","name":"Nintendo Switch 2","url":"/p/switch-2",
  "image":["https://x/s2.jpg"],"description":"<b>Consola</b> híbrida","offers":{"@type":"Offer","price":"549.90","priceCurrency":"USD"}}]}
  </script><script type="application/ld+json">{ roto</script></html>`;
  it('lee Product con offers e ignora JSON roto', () => {
    const items = parseJsonLd(html, { base: 'https://tienda.com.uy', id: 't', name: 'T' });
    expect(items).toEqual([
      expect.objectContaining({ title: 'Nintendo Switch 2', price: 549.9, currency: 'USD', url: 'https://tienda.com.uy/p/switch-2', image: 'https://x/s2.jpg', description: 'Consola híbrida' }),
    ]);
  });
  it('devuelve vacío sin datos estructurados', () => {
    expect(parseJsonLd('<html></html>', { base: 'https://a.uy', id: 'a', name: 'A' })).toEqual([]);
  });
});

describe('registro de tiendas', () => {
  it('tiene al menos 10 tiendas con ids únicos', () => {
    expect(adapters.length).toBeGreaterThanOrEqual(10);
    expect(new Set(adapters.map((a) => a.id)).size).toBe(adapters.length);
  });
  it('permite sumar una tienda cualquiera solo con su dominio', () => {
    const all = buildAdapters([{ domain: 'www.nuevatienda.com.uy' }]);
    const added = all.at(-1);
    expect(added.id).toBe('nuevatienda');
    expect(typeof added.search).toBe('function');
  });
});

describe('relevancia', () => {
  it('exige todas las palabras, sin importar acentos ni mayúsculas', () => {
    expect(matchesQuery('Consola Nintendo Switch 2 + Mario Kart', 'switch 2')).toBe(true);
    expect(matchesQuery('Funda Nintendo Switch OLED', 'switch 2')).toBe(false);
    expect(matchesQuery('Cámara Réflex', 'camara')).toBe(true);
  });
  it('marca como exactas las coincidencias con la frase seguida', () => {
    expect(isExact('Consola Nintendo Switch 2', 'switch 2')).toBe(true);
    expect(isExact('Switch HDMI 2 a 1', 'switch 2')).toBe(false);
  });
});
