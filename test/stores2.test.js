import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { decodeBody } from '../src/utils/util.js';
import { tyt, wooCurrency } from '../src/adapters/woo.js';
import { adapters } from '../src/adapters/index.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const read = (f) => decodeBody(fs.readFileSync(path.join(dir, f)));
const byId = (id) => adapters.find((a) => a.id === id);

const complete = (items, store) => {
  expect(items.length).toBeGreaterThan(0);
  for (const p of items) {
    expect(p.title).toBeTruthy();
    expect(p.price).toBeGreaterThan(0);
    expect(['USD', 'UYU']).toContain(p.currency);
    expect(p.url).toMatch(/^https:\/\//);
    expect(p.store).toBe(store);
  }
};

describe('tiendas nuevas (muestras reales)', () => {
  it('están registradas', () => {
    for (const id of ['tyt', 'nstore', 'digitaloutlet', 'aiwa']) expect(byId(id)).toBeTruthy();
  });

  it('TYT: toma la moneda que muestra la tienda, no la que declara la API', () => {
    const items = tyt.parse(read('tyt.json'));
    complete(items, 'TYT');
    const tv = items.find((p) => /65/.test(p.title) && /televisor/i.test(p.title));
    expect(tv).toMatchObject({ price: 790, currency: 'USD' });
  });

  it('nStore, Aiwa y Digital Outlet devuelven productos completos con imagen', () => {
    for (const [id, file, store] of [['nstore', 'nstore.html', 'nStore'], ['aiwa', 'aiwa.html', 'Aiwa'], ['digitaloutlet', 'digitaloutlet.html', 'Digital Outlet']]) {
      const items = byId(id).parse(read(file));
      complete(items, store);
      expect(items.some((p) => p.image)).toBe(true);
    }
  });
});

describe('wooCurrency', () => {
  it('prioriza el precio mostrado y si no, el código de la API', () => {
    expect(wooCurrency({ currency_code: 'UYU' }, '<span>USD&nbsp;790,00</span>')).toBe('USD');
    expect(wooCurrency({ currency_code: 'UYU' }, '<span>U$S 10</span>')).toBe('USD');
    expect(wooCurrency({ currency_code: 'USD' }, '<span>$ 1.290</span>')).toBe('UYU');
    expect(wooCurrency({ currency_code: 'UYU' }, '')).toBe('UYU');
    expect(wooCurrency({ currency_code: 'USD' })).toBe('USD');
  });
});
