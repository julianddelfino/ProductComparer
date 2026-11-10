# ComparadorUY

Buscás un producto y ves **el mismo producto en varias tiendas de tecnología de Uruguay**: imagen, descripción breve, precio (USD o UYU tal como lo lista la tienda), tienda de origen, link a la ficha y promociones bancarias cuando la tienda las publica. No busca "lo más barato": sirve para comparar.

- **Backend**: Node 22+, Express 5, cheerio. Un adaptador por plataforma de tienda en `src/adapters/` (LOi, Fucsia, WooCommerce, SME, nopCommerce, Shopify) más uno genérico con autodetección.
- **Frontend**: React + Vite (`web/`).
- Las tiendas (19) son una lista fija (`src/adapters/index.js`); sumar una es agregar su dominio. Sin base de datos ni API keys.

## Descubrir tiendas en la web (opcional)

Con una clave de API de búsqueda en `.env`, cada búsqueda también pregunta a la web qué sitios `.uy` venden el producto y los lee con el adaptador automático. Aparecen con 🌐.

- `BRAVE_API_KEY`, o bien `GOOGLE_API_KEY` + `GOOGLE_CX`. Sin clave, esta parte queda apagada.
- No se leen marketplaces que bloquean bots (Mercado Libre) ni sitios fuera de Uruguay.
- Una tienda descubierta solo se muestra si se pudo leer y tiene el producto.

## Levantar todo

```bash
cp .env.example .env
docker compose up --build
```

- App: http://localhost:5174 · API: http://localhost:8081 (`/api/search?q=...`)

Sin Docker:

```bash
npm install && npm --prefix web install
npm run dev                # API en :8081
npm --prefix web run dev   # web en :5174
```

## Tests

```bash
npm test                 # backend (Vitest, fixtures reales en test/fixtures)
npm --prefix web test    # frontend (Vitest + Testing Library)
npm run smoke            # consulta tiendas reales (necesita internet)
```
