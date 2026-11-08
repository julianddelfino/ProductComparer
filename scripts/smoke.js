// Smoke test contra las tiendas reales. Falla si menos de 3 tiendas responden con productos completos.
import { adapters } from '../src/adapters/index.js';
import { makeSearch } from '../src/search.js';

const q = process.argv[2] || 'samsung';
const out = await makeSearch(adapters)(q);
const complete = out.results.filter(
  (p) => p.title && p.image && p.price > 0 && ['USD', 'UYU'].includes(p.currency) && p.store && /^https?:\/\//.test(p.url),
);
const withResults = new Set(complete.map((p) => p.storeId));

console.log(`Consulta "${q}": ${out.results.length} resultados, ${complete.length} completos`);
for (const s of out.stores) console.log(` - ${s.name}: ${s.ok ? s.count + ' resultados' : 'FALLÓ ' + s.error}`);
for (const id of withResults) {
  const p = complete.find((x) => x.storeId === id);
  console.log(` ej ${p.store}: ${p.title} | ${p.currency} ${p.price} | ${p.url}`);
}
if (withResults.size < 3) {
  console.error(`FALLO: solo ${withResults.size} tiendas con resultados completos (mínimo 3)`);
  process.exit(1);
}
console.log('SMOKE OK');
