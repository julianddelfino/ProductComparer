import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { makeSearch } from './search.js';

export const DEFAULT_CATEGORY = 'tecnologia';
const categoryOf = (a) => a.category || DEFAULT_CATEGORY;

export function createApp(adapters, { distDir, searchOptions } = {}) {
  const app = express();
  // Una búsqueda (con su propia caché) por sección: Tecnología, Muebles…
  const searches = new Map();
  for (const c of new Set(adapters.map(categoryOf))) {
    searches.set(c, makeSearch(adapters.filter((a) => categoryOf(a) === c), searchOptions));
  }

  app.get('/api/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.status(400).json({ error: 'Ingresá al menos 2 caracteres' });
    if (q.length > 100) return res.status(400).json({ error: 'Búsqueda demasiado larga' });
    const category = String(req.query.cat || DEFAULT_CATEGORY);
    const search = searches.get(category);
    if (!search) return res.status(400).json({ error: 'Sección desconocida' });
    res.json({ ...(await search(q)), category });
  });

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }
  return app;
}
