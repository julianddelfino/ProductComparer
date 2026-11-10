import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { adapters } from './adapters/index.js';
import { expandQuery } from './synonyms.js';
import { providerFromEnv, makeDiscovery } from './discovery.js';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'dist');
const port = process.env.PORT || 8081;
// Opcional: con BRAVE_API_KEY (o GOOGLE_API_KEY + GOOGLE_CX) se suman tiendas encontradas en la web.
const provider = providerFromEnv();
const discover = provider ? makeDiscovery(provider) : null;
createApp(adapters, { distDir: dist, searchOptions: { synonyms: (q) => expandQuery(q), discover } }).listen(port, () =>
  console.log(`API en http://localhost:${port}${discover ? ' (descubrimiento web habilitado)' : ''}`),
);
