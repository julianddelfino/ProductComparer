import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeBody, extractBank } from '../src/utils/util.js';
import { zonatecno, electroventas } from '../src/adapters/fucsia.js';
import { mundogamer, caribesur } from '../src/adapters/sme.js';
import * as tranza from '../src/adapters/tranza.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const read = (f) => decodeBody(fs.readFileSync(path.join(dir, f)));

describe('extractBank', () => {
  it('reconoce bancos y medios de pago', () => {
    expect(extractBank('15% OFF con BBVA crédito')).toBe('BBVA');
    expect(extractBank('OCA 10% OFF toda la web')).toBe('OCA');
    expect(extractBank('Prex 10% menos')).toBe('Prex');
    expect(extractBank('Precio por transferencia')).toBe('Transferencia');
    expect(extractBank('Envío gratis')).toBeNull();
  });
});

describe('promos por banco (fixtures reales)', () => {
  it('ZonaTecno: BBVA con precio descontado menor al precio de venta', () => {
    const items = zonatecno.parse(read('zonatecno_samsung.html')).filter((p) => p.promos.length);
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) {
      const bbva = p.promos.find((x) => x.bank === 'BBVA');
      expect(bbva).toBeTruthy();
      expect(bbva.price).toBeGreaterThan(0);
      expect(bbva.price).toBeLessThan(p.price);
      expect(bbva.currency).toBe(p.currency);
    }
  });
  it('Electroventas: OCA', () => {
    const items = electroventas.parse(read('electroventas_tv.html'));
    expect(items.some((p) => p.promos.some((x) => x.bank === 'OCA'))).toBe(true);
  });
  it('Tranza: precio por transferencia menor al de lista', () => {
    const items = tranza.parse(read('tranza.html')).filter((p) => p.promos.length);
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) expect(p.promos[0].price).toBeLessThan(p.price);
  });
  it('MundoGamer: Prex; Caribe Sur sin promos de banco', () => {
    const mg = mundogamer.parse(read('mundogamer.html'));
    expect(mg.some((p) => p.promos.some((x) => x.bank === 'Prex' && x.price > 0))).toBe(true);
    expect(caribesur.parse(read('caribesur.html')).every((p) => p.promos.length === 0)).toBe(true);
  });
});
