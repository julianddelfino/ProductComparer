import { expandQuery } from './synonyms.js';

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Las búsquedas de las tiendas son difusas: dejamos solo títulos que contienen todas las palabras buscadas.
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return null; } };

export function matchesQuery(title, q) {
  const t = norm(title);
  return norm(q).split(/\s+/).filter(Boolean).every((w) => t.includes(w));
}

// Frase exacta (palabras seguidas): sirve para ordenar primero lo que más se parece a lo buscado.
export function isExact(title, q) {
  return norm(title).replace(/\s+/g, ' ').includes(norm(q).trim().replace(/\s+/g, ' '));
}

// `synonyms`: función q => [q, variantes...]. Por defecto no expande (solo la consulta original).
// `discover`: opcional, (q, hostsConocidos, opts) => adaptadores de tiendas encontradas en la web para esa búsqueda.
export function makeSearch(
  adapters,
  { timeout = 12000, ttl = 5 * 60 * 1000, now = Date.now, synonyms = (q) => [q], discover = null } = {},
) {
  const cache = new Map();

  async function runOne(adapter, queries) {
    const t0 = now();
    let timer;
    try {
      const deadline = new Promise((_, rej) => {
        timer = setTimeout(() => rej(new Error('timeout')), timeout + 500);
      });
      // Si una variante falla pero otra responde, la tienda cuenta como disponible.
      const settled = await Promise.race([
        Promise.allSettled(queries.map((v) => adapter.search(v, { timeout }))),
        deadline,
      ]);
      const okRuns = settled.filter((s) => s.status === 'fulfilled');
      if (!okRuns.length) throw settled[0].reason;
      const byUrl = new Map();
      for (const run of okRuns) for (const p of run.value) if (!byUrl.has(p.url)) byUrl.set(p.url, p);
      const results = [...byUrl.values()].filter((p) => queries.some((v) => matchesQuery(p.title, v)));
      return {
        store: { id: adapter.id, name: adapter.name, ok: true, count: results.length, ms: now() - t0, ...(adapter.discovered ? { discovered: true } : {}) },
        results,
      };
    } catch (e) {
      return {
        store: { id: adapter.id, name: adapter.name, ok: false, count: 0, error: String(e.message || e), ...(adapter.discovered ? { discovered: true } : {}) },
        results: [],
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return async function search(q) {
    const key = q.trim().toLowerCase();
    const hit = cache.get(key);
    if (hit && now() - hit.at < ttl) return hit.value;
    const queries = synonyms(q);
    // Después de las tiendas fijas se buscan tiendas nuevas en la web; si eso falla, no rompe nada.
    const parts = await Promise.all(adapters.map((a) => runOne(a, queries)));
    let discovery = { enabled: Boolean(discover), stores: 0 };
    if (discover) {
      try {
        const known = [...new Set(parts.flatMap((p) => p.results).map((r) => hostOf(r.url)).filter(Boolean))];
        const found = await discover(q, known, { timeout: Math.min(timeout, 8000) });
        // Las tiendas descubiertas que no se pudieron leer o no tienen el producto no se listan.
        const extra = (await Promise.all(found.map((a) => runOne(a, queries)))).filter((p) => p.store.ok && p.store.count > 0);
        parts.push(...extra);
        discovery = { enabled: true, stores: extra.length, checked: found.length };
      } catch (e) {
        discovery = { enabled: true, stores: 0, error: String(e.message || e) };
      }
    }
    const value = {
      query: q,
      searchedAs: queries,
      discovery,
      stores: parts.map((p) => p.store),
      results: parts
        .flatMap((p) => p.results)
        .map((r) => ({ ...r, exact: queries.some((v) => isExact(r.title, v)) }))
        .sort((a, b) => Number(b.exact) - Number(a.exact)),
    };
    if (parts.some((p) => p.store.ok)) cache.set(key, { at: now(), value });
    return value;
  };
}
