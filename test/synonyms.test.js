import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { expandQuery } from '../src/synonyms.js';
import { createApp } from '../src/app.js';

describe('expandQuery', () => {
  it('hervidor eléctrico incluye "jarra electrica"', () => {
    const v = expandQuery('Hervidor Eléctrico');
    expect(v[0]).toBe('Hervidor Eléctrico');
    expect(v).toContain('jarra electrica');
    expect(v.length).toBeLessThanOrEqual(3);
  });
  it('reemplaza solo palabras completas y conserva el resto', () => {
    expect(expandQuery('tv samsung 55')).toContain('televisor samsung 55');
    expect(expandQuery('atv samsung')).toEqual(['atv samsung']);
  });
  it('sin sinónimos devuelve solo la consulta', () => {
    expect(expandQuery('switch 2')).toEqual(['switch 2']);
  });
});

describe('búsqueda con sinónimos (caso LOi)', () => {
  // Simula a LOi: su buscador solo entiende "jarra electrica".
  const loiLike = {
    id: 'loi', name: 'LOi',
    search: async (q) =>
      /jarra electrica/i.test(q)
        ? [{ title: 'Jarra Eléctrica MIDEA 1.7L', image: 'https://x/i.jpg', description: '', price: 1490, currency: 'UYU', store: 'LOi', storeId: 'loi', url: 'https://loi.com.uy/ficha/jarra' }]
        : [],
  };

  it('con sinónimos encuentra la jarra al buscar hervidor eléctrico', async () => {
    const app = createApp([loiLike], { searchOptions: { synonyms: (q) => expandQuery(q) } });
    const res = await request(app).get('/api/search').query({ q: 'hervidor electrico' });
    expect(res.body.results.map((r) => r.title)).toEqual(['Jarra Eléctrica MIDEA 1.7L']);
    expect(res.body.stores[0]).toMatchObject({ ok: true, count: 1 });
    expect(res.body.searchedAs).toContain('jarra electrica');
  });

  it('sin sinónimos (comportamiento anterior) no la encuentra', async () => {
    const res = await request(createApp([loiLike])).get('/api/search').query({ q: 'hervidor electrico' });
    expect(res.body.results).toEqual([]);
  });

  it('si una variante falla pero otra responde, la tienda sigue disponible', async () => {
    let n = 0;
    const flaky = { id: 'f', name: 'F', search: async (q) => { if (n++ === 0) throw new Error('HTTP 429'); return [{ title: `Jarra electrica ${q}`, price: 1, currency: 'UYU', store: 'F', storeId: 'f', url: `https://f/${n}` }]; } };
    const app = createApp([flaky], { searchOptions: { synonyms: (q) => expandQuery(q) } });
    const res = await request(app).get('/api/search').query({ q: 'hervidor electrico' });
    expect(res.body.stores[0].ok).toBe(true);
    expect(res.body.results.length).toBeGreaterThan(0);
  });
});
