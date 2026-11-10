import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { storeHost, groupByStore, braveProvider, googleProvider, providerFromEnv, makeDiscovered, makeDiscovery } from '../src/discovery.js';
import { createApp } from '../src/app.js';

const item = (storeId, store, url, title = 'Placa RTX 5070 12GB') => ({ title, image: '', description: '', price: 900, currency: 'USD', store, storeId, url });
const jsonRes = (body, ok = true, status = 200) => ({ ok, status, json: async () => body });

describe('storeHost', () => {
  it('acepta solo tiendas uruguayas por https', () => {
    expect(storeHost('https://www.tienda.com.uy/p/1')).toBe('www.tienda.com.uy');
    expect(storeHost('https://tienda.uy/x')).toBe('tienda.uy');
    expect(storeHost('http://tienda.com.uy/x')).toBeNull();
    expect(storeHost('https://tienda.com.ar/x')).toBeNull();
    expect(storeHost('https://amazon.com/x')).toBeNull();
    expect(storeHost('no es una url')).toBeNull();
  });
  it('rechaza IPs, hosts internos y sitios bloqueados', () => {
    expect(storeHost('https://127.0.0.1/x')).toBeNull();
    expect(storeHost('https://localhost/x')).toBeNull();
    expect(storeHost('https://listado.mercadolibre.com.uy/rtx')).toBeNull();
    expect(storeHost('https://tiendamia.com.uy/p')).toBeNull();
    expect(storeHost('https://www.desertcart.uy/p')).toBeNull();
    expect(storeHost('https://www.gub.uy/tramites')).toBeNull();
  });
});

describe('groupByStore', () => {
  it('agrupa por tienda, saca las conocidas y respeta el tope', () => {
    const urls = ['https://www.a.com.uy/1', 'https://a.com.uy/2', 'https://b.com.uy/1', 'https://conocida.com.uy/1', 'https://c.com.uy/1', 'https://x.com/1'];
    const g = groupByStore(urls, { exclude: ['www.conocida.com.uy'], max: 2 });
    expect(g.map((x) => x.host)).toEqual(['www.a.com.uy', 'b.com.uy']);
    expect(g[0].urls).toHaveLength(2);
  });
});

describe('proveedores', () => {
  it('Brave: manda la clave en el header y devuelve las URLs', async () => {
    const f = vi.fn().mockResolvedValue(jsonRes({ web: { results: [{ url: 'https://a.com.uy/1' }, { url: 'https://b.com.uy/2' }] } }));
    expect(await braveProvider('k123', { fetchImpl: f })('rtx 5070')).toEqual(['https://a.com.uy/1', 'https://b.com.uy/2']);
    const [url, init] = f.mock.calls[0];
    expect(url).toContain('q=rtx%205070');
    expect(url).not.toContain('k123');
    expect(init.headers['X-Subscription-Token']).toBe('k123');
  });
  it('Brave: un error HTTP se informa', async () => {
    const f = vi.fn().mockResolvedValue(jsonRes({}, false, 429));
    await expect(braveProvider('k', { fetchImpl: f })('x')).rejects.toThrow('Brave HTTP 429');
  });
  it('Google: pide resultados de Uruguay y devuelve los links', async () => {
    const f = vi.fn().mockResolvedValue(jsonRes({ items: [{ link: 'https://a.com.uy/1' }] }));
    expect(await googleProvider('k', 'cx1', { fetchImpl: f })('rtx')).toEqual(['https://a.com.uy/1']);
    expect(f.mock.calls[0][0]).toContain('gl=uy');
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('sin claves no hay proveedor', () => {
    expect(providerFromEnv({})).toBeNull();
    expect(providerFromEnv({ GOOGLE_API_KEY: 'k' })).toBeNull();
    expect(typeof providerFromEnv({ BRAVE_API_KEY: 'k' })).toBe('function');
    expect(typeof providerFromEnv({ GOOGLE_API_KEY: 'k', GOOGLE_CX: 'c' })).toBe('function');
  });
});

describe('tienda descubierta', () => {
  const ld = `<script type="application/ld+json">${JSON.stringify({ '@type': 'Product', name: 'Placa RTX 5070 12GB', url: '/p/rtx', image: '/i.jpg', offers: { price: '899', priceCurrency: 'USD' } })}</script>`;
  it('si el buscador del sitio no se entiende, lee la página que devolvió la búsqueda web', async () => {
    const auto = { search: async () => [] };
    const fetchPage = vi.fn().mockResolvedValue(ld);
    const a = makeDiscovered({ host: 'www.nueva.com.uy', urls: ['https://www.nueva.com.uy/p/rtx'] }, { cache: new Map([['nueva.com.uy', auto]]), fetchPage });
    const r = await a.search('rtx 5070', {});
    expect(a).toMatchObject({ id: 'web:nueva.com.uy', name: 'Nueva', discovered: true });
    expect(r[0]).toMatchObject({ title: 'Placa RTX 5070 12GB', price: 899, currency: 'USD', url: 'https://www.nueva.com.uy/p/rtx', store: 'Nueva' });
  });
  it('makeDiscovery consulta al proveedor con contexto de Uruguay y excluye las conocidas', async () => {
    const provider = vi.fn().mockResolvedValue(['https://nueva.com.uy/1', 'https://conocida.com.uy/1']);
    const found = await makeDiscovery(provider)('rtx 5070', ['conocida.com.uy']);
    expect(provider.mock.calls[0][0]).toBe('rtx 5070 precio Uruguay');
    expect(found.map((a) => a.id)).toEqual(['web:nueva.com.uy']);
  });
});

describe('búsqueda con descubrimiento', () => {
  const fija = { id: 'fija', name: 'Fija', search: async () => [item('fija', 'Fija', 'https://fija.com.uy/1')] };
  const nueva = { id: 'web:nueva.com.uy', name: 'Nueva', discovered: true, search: async () => [item('web:nueva.com.uy', 'Nueva', 'https://nueva.com.uy/1')] };
  const vacia = { id: 'web:vacia.com.uy', name: 'Vacia', discovered: true, search: async () => [] };
  const get = (app) => request(app).get('/api/search').query({ q: 'rtx 5070' });

  it('suma las tiendas nuevas con resultados y no lista las vacías', async () => {
    const discover = vi.fn().mockResolvedValue([nueva, vacia]);
    const res = await get(createApp([fija], { searchOptions: { discover } }));
    expect(discover.mock.calls[0][1]).toEqual(['fija.com.uy']);
    expect(res.body.stores.map((s) => s.id)).toEqual(['fija', 'web:nueva.com.uy']);
    expect(res.body.stores[1].discovered).toBe(true);
    expect(res.body.results).toHaveLength(2);
    expect(res.body.discovery).toMatchObject({ enabled: true, stores: 1, checked: 2 });
  });
  it('si la búsqueda web falla, las tiendas fijas siguen respondiendo', async () => {
    const res = await get(createApp([fija], { searchOptions: { discover: async () => { throw new Error('Brave HTTP 429'); } } }));
    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.discovery).toMatchObject({ enabled: true, stores: 0, error: 'Brave HTTP 429' });
  });
  it('sin clave el descubrimiento queda apagado', async () => {
    const res = await get(createApp([fija]));
    expect(res.body.discovery).toEqual({ enabled: false, stores: 0 });
  });
});
