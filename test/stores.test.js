import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { decodeBody } from '../src/utils/util.js';
import { makeNop, banifox } from '../src/adapters/tranza.js';
import { adapters } from '../src/adapters/index.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

describe('tiendas de componentes de PC', () => {
  it('el registro incluye las tiendas de hardware, sin ids repetidos', () => {
    const ids = adapters.map((a) => a.id);
    for (const id of ['thot', 'laaca', 'pccompu', 'banifox']) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of adapters) expect(typeof a.search).toBe('function');
  });

  it('la fábrica nopCommerce sirve para otra tienda (misma maqueta que Tranza)', () => {
    const html = decodeBody(fs.readFileSync(path.join(dir, 'tranza.html')));
    const other = makeNop({ id: 'otra', name: 'Otra', base: 'https://otra.example' });
    const items = other.parse(html);
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]).toMatchObject({ store: 'Otra', storeId: 'otra' });
    expect(items[0].price).toBeGreaterThan(0);
    expect(banifox.name).toBe('Banifox');
  });
});
