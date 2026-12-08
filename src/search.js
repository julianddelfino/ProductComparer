import { expandQuery } from './synonyms.js';

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Las búsquedas de las tiendas son difusas: dejamos solo títulos que contienen todas las palabras buscadas.
export function matchesQuery(title, q) {
  const t = norm(title);
  return norm(q).split(/\s+/).filter(Boolean).every((w) => t.includes(w));
}

// Frase exacta (palabras seguidas): sirve para ordenar primero lo que más se parece a lo buscado.
export function isExact(title, q) {
  return norm(title).replace(/\s+/g, ' ').includes(norm(q).trim().replace(/\s+/g, ' '));
}

// `synonyms`: función q => [q, variantes...]. Por defecto no expande (solo la consulta original).
export function makeSearch(
  adapters,
  { timeout = 12000, ttl = 5 * 60 * 1000, now = Date.now, synonyms = (q) => [q] } = {},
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
        store: { id: adapter.id, name: adapter.name, ok: true, count: results.length, ms: now() - t0 },
        results,
      };
    } catch (e) {
      return {
        store: { id: adapter.id, name: adapter.name, ok: false, count: 0, error: String(e.message || e) },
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
    const parts = await Promise.all(adapters.map((a) => runOne(a, queries)));
    const value = {
      query: q,
      searchedAs: queries,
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
