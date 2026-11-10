// Descubrimiento de tiendas: pregunta a una API de búsqueda web qué sitios uruguayos venden el producto
// y los lee con el adaptador automático. Es opcional: sin clave de API no hace nada.
import { makeAuto, parseJsonLd } from './adapters/generic.js';
import { fetchText } from './utils/util.js';

// Sitios que no se leen: marketplaces que bloquean bots, redes, comparadores y tiendas excluidas a pedido.
const BLOCKED = /(^|\.)(mercadolibre|mercadoshops|tiendamia|desertcart|facebook|instagram|youtube|twitter|x|tiktok|wikipedia|google|gub|edu|org|pedidosya|linkedin|ubuy)\./i;

// Solo dominios uruguayos por https y con nombre (nunca IPs ni hosts internos).
export function storeHost(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.uy$/.test(host)) return null;
  if (BLOCKED.test(`${host}.`) || BLOCKED.test(host)) return null;
  return host;
}

const bare = (host) => host.replace(/^www\./, '');

// Agrupa las URLs de la búsqueda por tienda, sin las ya conocidas y con un tope.
export function groupByStore(urls, { exclude = [], max = 8 } = {}) {
  const skip = new Set(exclude.map(bare));
  const byHost = new Map();
  for (const url of urls) {
    const host = storeHost(url);
    if (!host || skip.has(bare(host))) continue;
    const key = bare(host);
    if (!byHost.has(key)) {
      if (byHost.size >= max) continue;
      byHost.set(key, { host, urls: [] });
    }
    byHost.get(key).urls.push(url);
  }
  return [...byHost.values()];
}

// ---------- Proveedores de búsqueda web ----------
export function braveProvider(key, { fetchImpl = fetch } = {}) {
  return async (q, { timeout = 8000 } = {}) => {
    const url = `https://api.search.brave.com/res/v1/web/search?count=20&q=${encodeURIComponent(q)}`;
    const res = await fetchImpl(url, {
      headers: { Accept: 'application/json', 'X-Subscription-Token': key },
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new Error(`Brave HTTP ${res.status}`);
    return ((await res.json()).web?.results || []).map((r) => r.url).filter(Boolean);
  };
}

export function googleProvider(key, cx, { fetchImpl = fetch } = {}) {
  return async (q, { timeout = 8000 } = {}) => {
    const urls = [];
    for (const start of [1, 11]) {
      const url = `https://www.googleapis.com/customsearch/v1?gl=uy&cr=countryUY&num=10&start=${start}&cx=${encodeURIComponent(cx)}&key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}`;
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeout) });
      if (!res.ok) throw new Error(`Google HTTP ${res.status}`);
      const items = (await res.json()).items || [];
      urls.push(...items.map((i) => i.link).filter(Boolean));
      if (items.length < 10) break;
    }
    return urls;
  };
}

// Elige el proveedor según las variables de entorno. Devuelve null si no hay clave.
export function providerFromEnv(env = process.env) {
  if (env.BRAVE_API_KEY) return braveProvider(env.BRAVE_API_KEY);
  if (env.GOOGLE_API_KEY && env.GOOGLE_CX) return googleProvider(env.GOOGLE_API_KEY, env.GOOGLE_CX);
  return null;
}

const titleCase = (host) => {
  const n = bare(host).split('.')[0];
  return n.charAt(0).toUpperCase() + n.slice(1);
};

// Adaptador de una tienda descubierta: primero su buscador; si no se entiende, las páginas que devolvió la búsqueda web.
export function makeDiscovered({ host, urls }, { cache = new Map(), fetchPage = fetchText } = {}) {
  const key = bare(host);
  const base = `https://${host}`;
  const id = `web:${key}`;
  const name = titleCase(host);
  if (!cache.has(key)) cache.set(key, makeAuto({ id, name, base }));
  const auto = cache.get(key);
  return {
    id, name, discovered: true,
    async search(q, opts) {
      const found = await auto.search(q, opts).catch(() => []);
      if (found.length) return found;
      const pages = await Promise.allSettled(urls.slice(0, 3).map((u) => fetchPage(u, opts)));
      return pages.flatMap((p) => (p.status === 'fulfilled' ? parseJsonLd(p.value, { base, id, name }) : []));
    },
  };
}

// discover(q, knownHosts) => adaptadores de tiendas nuevas para esa búsqueda.
export function makeDiscovery(provider, { max = 8, suffix = 'precio Uruguay', fetchPage } = {}) {
  const cache = new Map();
  return async function discover(q, exclude = [], opts) {
    const urls = await provider(`${q} ${suffix}`, opts);
    return groupByStore(urls, { exclude, max }).map((g) => makeDiscovered(g, { cache, fetchPage }));
  };
}
