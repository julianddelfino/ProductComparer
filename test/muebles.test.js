import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { decodeBody } from '../src/utils/util.js';
import { adapters, buildAdapters, CATEGORIES } from '../src/adapters/index.js';
import { createApp } from '../src/app.js';
import { expandQuery } from '../src/synonyms.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const read = (f) => decodeBody(fs.readFileSync(path.join(dir, f)));
const byId = (id) => adapters.find((a) => a.id === id);

describe('sección muebles: registro', () => {
  it('cada tienda tiene una sección conocida y las mueblerías están en "muebles"', () => {
    for (const a of adapters) expect(Object.keys(CATEGORIES)).toContain(a.category);
    const muebles = adapters.filter((a) => a.category === 'muebles').map((a) => a.id);
    expect(muebles).toEqual(['divino', 'compramas', 'samic', 'mulata', 'casabrava', 'mobili']);
    expect(byId('loi').category).toBe('tecnologia');
  });

  it('una tienda extra puede ir a otra sección', () => {
    const extra = buildAdapters([{ domain: 'www.otra.com.uy', category: 'muebles' }]).at(-1);
    expect(extra).toMatchObject({ id: 'otra', category: 'muebles' });
    expect(typeof extra.search).toBe('function');
  });
});

describe('sección muebles: muestras reales', () => {
  const cases = [
    ['divino', 'divino.html', 'Divino'],
    ['compramas', 'compramas.html', 'CompraMás'],
    ['samic', 'samic.html', 'SAMIC'],
    ['mulata', 'mulata.html', 'Mulata'],
    ['casabrava', 'casabrava.json', 'Casa Brava'],
    ['mobili', 'mobili.json', 'Mobili'],
  ];
  it.each(cases)('%s devuelve productos completos', (id, file, store) => {
    const items = byId(id).parse(read(file));
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) {
      expect(p.title).toBeTruthy();
      expect(p.price).toBeGreaterThan(0);
      expect(['USD', 'UYU']).toContain(p.currency);
      expect(p.url).toMatch(/^https:\/\//);
      expect(p.store).toBe(store);
    }
    expect(items.some((p) => p.image)).toBe(true);
  });
});

describe('API por sección', () => {
  const item = (storeId, title) => ({ title, image: '', description: '', price: 1, currency: 'UYU', store: storeId, storeId, url: `https://${storeId}/1` });
  const tech = { id: 'tech', name: 'Tech', category: 'tecnologia', search: async () => [item('tech', 'Mesa para notebook')] };
  const mueble = { id: 'mueble', name: 'Mueble', category: 'muebles', search: async () => [item('mueble', 'Mesa de comedor')] };
  const app = createApp([tech, mueble]);

  it('sin cat busca en tecnología', async () => {
    const res = await request(app).get('/api/search').query({ q: 'mesa' });
    expect(res.body.category).toBe('tecnologia');
    expect(res.body.stores.map((s) => s.id)).toEqual(['tech']);
  });
  it('cat=muebles busca solo en mueblerías', async () => {
    const res = await request(app).get('/api/search').query({ q: 'mesa', cat: 'muebles' });
    expect(res.body.category).toBe('muebles');
    expect(res.body.stores.map((s) => s.id)).toEqual(['mueble']);
    expect(res.body.results.map((r) => r.title)).toEqual(['Mesa de comedor']);
  });
  it('una sección desconocida da 400', async () => {
    const res = await request(app).get('/api/search').query({ q: 'mesa', cat: 'autos' });
    expect(res.status).toBe(400);
  });
});

describe('sinónimos de muebles', () => {
  it('sofá también busca sillón', () => {
    expect(expandQuery('sofa 3 cuerpos')).toContain('sillon 3 cuerpos');
  });
});

describe('foto del producto en tiendas Fenicio', () => {
  it('Divino: usa la foto del catálogo, no la cocarda de promo', () => {
    const items = byId('divino').parse(read('divino.html'));
    expect(items[0].image).toContain('/catalogo/');
    expect(items.every((p) => !/grupoproductos|iconos/.test(p.image))).toBe(true);
  });
});
