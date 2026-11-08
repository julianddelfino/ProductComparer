import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeBody, parsePrice, truncate } from '../src/utils/util.js';
import * as loi from '../src/adapters/loi.js';
import { zonatecno, electroventas } from '../src/adapters/fucsia.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const read = (f) => decodeBody(fs.readFileSync(path.join(dir, f)));

function expectValid(items, store) {
  expect(items.length).toBeGreaterThan(0);
  for (const p of items) {
    expect(p.title).toBeTruthy();
    expect(p.url).toMatch(/^https:\/\//);
    expect(p.price).toBeGreaterThan(0);
    expect(['USD', 'UYU']).toContain(p.currency);
    expect(p.store).toBe(store);
    expect(typeof p.description).toBe('string');
    if (p.image) expect(p.image).toMatch(/^https?:\/\//);
  }
  expect(items.filter((p) => p.image).length).toBeGreaterThan(items.length / 2);
}

describe('util', () => {
  it('parsePrice entiende formatos uruguayos', () => {
    expect(parsePrice('69,00')).toBe(69);
    expect(parsePrice('1.039')).toBe(1039);
    expect(parsePrice('1.039,50')).toBe(1039.5);
    expect(parsePrice('198.88')).toBe(198.88);
    expect(parsePrice('')).toBeNull();
  });
  it('truncate corta textos largos', () => {
    expect(truncate('a '.repeat(200)).length).toBeLessThanOrEqual(160);
  });
});

describe('adaptadores (fixtures reales)', () => {
  it('LOi', () => {
    const items = loi.parse(read('loi_tv.json'));
    expectValid(items, 'LOi');
    expect(items.some((p) => /tv/i.test(p.title))).toBe(true);
  });
  it('ZonaTecno', () => {
    const items = zonatecno.parse(read('zonatecno_samsung.html'));
    expectValid(items, 'ZonaTecno');
    expect(items.some((p) => /samsung/i.test(p.title))).toBe(true);
  });
  it('Electroventas', () => {
    const items = electroventas.parse(read('electroventas_tv.html'));
    expectValid(items, 'Electroventas');
    expect(items.some((p) => p.currency === 'UYU')).toBe(true);
  });
  it('ZonaTecno trae precios en USD', () => {
    const items = zonatecno.parse(read('zonatecno_samsung.html'));
    expect(items.some((p) => p.currency === 'USD')).toBe(true);
  });
  it('HTML sin productos devuelve lista vacía', () => {
    expect(zonatecno.parse('<html></html>')).toEqual([]);
    expect(loi.parse({ products: [] })).toEqual([]);
  });
});
