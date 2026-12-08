import React, { useState, useMemo } from 'react';
import ProductCard from './ProductCard.jsx';
import { bankTheme } from './bankTheme.js';
import { sortByPrice } from './format.js';

export const SECTIONS = [
  { id: 'tecnologia', label: 'Tecnología', icon: '💻', placeholder: 'Ej: Samsung Galaxy, notebook, heladera…' },
  { id: 'muebles', label: 'Muebles', icon: '🛋️', placeholder: 'Ej: sofá, mesa de comedor, colchón…' },
];

export default function App({ fetchImpl }) {
  const [section, setSection] = useState('tecnologia');
  const [query, setQuery] = useState('');
  const [state, setState] = useState({ status: 'idle', data: null, error: null });
  const [storeFilter, setStoreFilter] = useState(null);
  const [refine, setRefine] = useState('');
  const [bankFilter, setBankFilter] = useState(null);
  const [order, setOrder] = useState('relevance');

  async function runSearch(q, cat) {
    setState({ status: 'loading', data: null, error: null });
    setStoreFilter(null);
    setBankFilter(null);
    setRefine('');
    try {
      const res = await (fetchImpl || fetch)(`/api/search?q=${encodeURIComponent(q)}&cat=${encodeURIComponent(cat)}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `Error ${res.status}`);
      setState({ status: 'done', data: body, error: null });
    } catch (err) {
      setState({ status: 'error', data: null, error: err.message });
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    runSearch(q, section);
  }

  // Al cambiar de sección se repite la búsqueda actual en las tiendas de esa sección.
  function changeSection(id) {
    if (id === section) return;
    setSection(id);
    const q = query.trim();
    if (q.length >= 2 && state.status !== 'idle') runSearch(q, id);
    else setState({ status: 'idle', data: null, error: null });
  }

  const current = SECTIONS.find((s) => s.id === section);

  const banks = useMemo(() => {
    const set = new Set();
    for (const p of state.data?.results || []) for (const pr of p.promos || []) if (pr.bank) set.add(pr.bank);
    return [...set].sort();
  }, [state.data]);

  const visible = useMemo(() => {
    if (!state.data) return [];
    const words = refine.toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = state.data.results.filter(
      (p) =>
        (!storeFilter || p.storeId === storeFilter) &&
        (!bankFilter || (p.promos || []).some((pr) => pr.bank === bankFilter)) &&
        words.every((w) => p.title.toLowerCase().includes(w)),
    );
    return sortByPrice(filtered, order);
  }, [state.data, storeFilter, bankFilter, refine, order]);

  return (
    <main>
      <h1>Comparador UY</h1>
      <p className="sub">Buscá un producto y mirá dónde se vende en Uruguay.</p>
      <div className="sections" aria-label="Secciones">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`section ${section === s.id ? 'on' : ''}`}
            aria-pressed={section === s.id}
            onClick={() => changeSection(s.id)}
          >
            <span aria-hidden="true">{s.icon}</span> {s.label}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} role="search">
        <input
          aria-label="Producto"
          placeholder={current.placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={state.status === 'loading'}>
          Buscar
        </button>
      </form>

      {state.status === 'loading' && <p role="status">Buscando en las tiendas…</p>}
      {state.status === 'error' && <p role="alert">No se pudo buscar: {state.error}</p>}

      {state.status === 'done' && (
        <>
          <div className="stores" aria-label="Tiendas con resultados">
            {state.data.stores
              .filter((s) => s.ok && s.count > 0)
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip ${storeFilter === s.id ? 'on' : ''}`}
                  aria-pressed={storeFilter === s.id}
                  onClick={() => setStoreFilter(storeFilter === s.id ? null : s.id)}
                >
                  {s.name} ({s.count})
                </button>
              ))}
          </div>
          {state.data.stores.some((s) => !s.ok) && (
            <p className="sub" data-testid="store-failures">
              No respondieron: {state.data.stores.filter((s) => !s.ok).map((s) => s.name).join(', ')}
            </p>
          )}
          {state.data.results.length === 0 && state.data.stores.every((s) => s.ok) && (
            <p className="sub">Ninguna de las {state.data.stores.length} tiendas consultadas tiene ese producto.</p>
          )}
          {banks.length > 0 && (
            <div className="stores" aria-label="Bancos y medios de pago">
              <span className="sub">Promos con:</span>
              {banks.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`chip ${bankFilter === b ? 'on' : ''}`}
                  style={{ '--chip': bankTheme(b).color }}
                  aria-pressed={bankFilter === b}
                  onClick={() => setBankFilter(bankFilter === b ? null : b)}
                >
                  {b}
                </button>
              ))}
            </div>
          )}
          <input
            className="refine"
            aria-label="Filtrar resultados"
            placeholder="Filtrar resultados (ej: 55 pulgadas)"
            value={refine}
            onChange={(e) => setRefine(e.target.value)}
          />
          <div className="toolbar">
            <p role="status">
              {visible.length} resultado{visible.length === 1 ? '' : 's'}
            </p>
            <label className="sort">
              Ordenar por
              <select aria-label="Ordenar por" value={order} onChange={(e) => setOrder(e.target.value)}>
                <option value="relevance">Relevancia</option>
                <option value="asc">Precio: menor a mayor</option>
                <option value="desc">Precio: mayor a menor</option>
              </select>
            </label>
          </div>
          <div className="grid">
            {visible.map((p) => (
              <ProductCard key={p.url} product={p} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
