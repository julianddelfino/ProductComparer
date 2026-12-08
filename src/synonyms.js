// Cada tienda nombra distinto al mismo producto (p. ej. LOi vende "Jarra Eléctrica", no "hervidor").
// Grupos de términos equivalentes, sin tildes y en minúscula.
export const SYNONYM_GROUPS = [
  ['hervidor electrico', 'jarra electrica', 'pava electrica'],
  ['tv', 'televisor', 'television'],
  ['celular', 'smartphone', 'telefono celular'],
  ['heladera', 'refrigerador', 'frigorifico'],
  ['notebook', 'laptop', 'portatil'],
  ['lavarropas', 'lavadora'],
  ['auriculares', 'audifonos'],
  ['parlante', 'altavoz', 'bocina'],
  ['microondas', 'horno microondas'],
  ['freidora de aire', 'air fryer'],
  ['cafetera', 'maquina de cafe'],
  ['mouse', 'raton'],
  ['teclado', 'keyboard'],
  ['tablet', 'tableta'],
  // Muebles
  ['sofa', 'sillon'],
  ['ropero', 'placard', 'placar'],
  ['mesa de luz', 'mesita de luz'],
  ['comoda', 'cajonera'],
  ['mesa ratona', 'mesa de centro'],
];

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Devuelve la consulta original más hasta `max - 1` variantes con sinónimos.
export function expandQuery(q, groups = SYNONYM_GROUPS, max = 3) {
  const base = norm(q);
  const out = [q.trim()];
  const seen = new Set([base]);
  for (const group of groups) {
    for (const term of group) {
      const re = new RegExp(`(^|\\s)${esc(term)}(?=\\s|$)`);
      if (!re.test(base)) continue;
      for (const other of group) {
        if (other === term) continue;
        const variant = base.replace(re, (_, pre) => `${pre}${other}`);
        if (!seen.has(variant) && out.length < max) {
          seen.add(variant);
          out.push(variant);
        }
      }
    }
  }
  return out;
}
