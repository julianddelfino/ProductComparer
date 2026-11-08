import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { adapters } from './adapters/index.js';
import { expandQuery } from './synonyms.js';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'dist');
const port = process.env.PORT || 8081;
createApp(adapters, { distDir: dist, searchOptions: { synonyms: (q) => expandQuery(q) } }).listen(port, () =>
  console.log(`API en http://localhost:${port}`),
);
