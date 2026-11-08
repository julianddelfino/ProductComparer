import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { makeSearch } from './search.js';

export function createApp(adapters, { distDir, searchOptions } = {}) {
  const app = express();
  const search = makeSearch(adapters, searchOptions);

  app.get('/api/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.status(400).json({ error: 'Ingresá al menos 2 caracteres' });
    if (q.length > 100) return res.status(400).json({ error: 'Búsqueda demasiado larga' });
    res.json(await search(q));
  });

  if (distDir && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }
  return app;
}
