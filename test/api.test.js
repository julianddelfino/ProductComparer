import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const item = (storeId, title) => ({
  title, image: 'https://x/i.jpg', description: 'd', price: 10, currency: 'USD',
  store: storeId, storeId, url: `https://${storeId}/${title}`,
});
const ok = { id: 'a', name: 'A', search: async (q) => [item('a', q)] };
const bad = { id: 'b', name: 'B', search: async () => { throw new Error('HTTP 500'); } };
const slow = { id: 'c', name: 'C', search: () => new Promise(() => {}) };

describe('GET /api/search', () => {
  it('agrega resultados y tolera tiendas caídas', async () => {
    const app = createApp([ok, bad], {});
    const res = await request(app).get('/api/search?q=tv');
    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.stores.find((s) => s.id === 'b')).toMatchObject({ ok: false, error: 'HTTP 500' });
    expect(res.body.stores.find((s) => s.id === 'a')).toMatchObject({ ok: true, count: 1 });
  });
  it('corta tiendas que no responden', async () => {
    const app = createApp([ok, slow], { searchOptions: { timeout: 50 } });
    const res = await request(app).get('/api/search?q=tv');
    expect(res.body.stores.find((s) => s.id === 'c').ok).toBe(false);
    expect(res.body.results).toHaveLength(1);
  });
  it('rechaza consultas cortas', async () => {
    const res = await request(createApp([ok])).get('/api/search?q=a');
    expect(res.status).toBe(400);
  });
  it('cachea resultados', async () => {
    let calls = 0;
    const counting = { id: 'z', name: 'Z', search: async () => { calls++; return []; } };
    const app = createApp([counting]);
    await request(app).get('/api/search?q=tv');
    await request(app).get('/api/search?q=TV');
    expect(calls).toBe(1);
  });
});
