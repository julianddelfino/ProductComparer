export function parsePrice(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  let s = String(raw).replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

const BANKS = [
  ['BBVA', /bbva/i], ['OCA', /\boca\b/i], ['Itaú', /ita[uú]/i], ['Santander', /santander/i],
  ['Scotiabank', /scotia/i], ['BROU', /\bbrou\b/i], ['Prex', /prex/i], ['HSBC', /hsbc/i],
  ['Visa', /\bvisa\b/i], ['Mastercard', /master\s?card/i], ['Anda', /\banda\b/i],
  ['Creditel', /creditel/i], ['Transferencia', /transferencia/i],
];

// Devuelve el banco / medio de pago que nombra un texto de promoción, o null.
export function extractBank(label) {
  const hit = BANKS.find(([, re]) => re.test(String(label || '')));
  return hit ? hit[0] : null;
}

export function makePromo(label, price, currency) {
  const clean = String(label || '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return { label: clean, bank: extractBank(clean), price: price ?? null, currency: currency || null };
}

export function truncate(text, max = 160) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

export function absUrl(href, base) {
  if (!href) return '';
  if (href.startsWith('//')) return 'https:' + href;
  try {
    return new URL(href, base).toString();
  } catch {
    return '';
  }
}

export function decodeBody(buffer, contentType = '') {
  const buf = Buffer.from(buffer);
  let charset = (/charset=([\w-]+)/i.exec(contentType) || [])[1];
  if (!charset) {
    const head = buf.subarray(0, 2048).toString('latin1');
    charset = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(head) || [])[1];
  }
  try {
    return new TextDecoder(charset || 'utf-8').decode(buf);
  } catch {
    return buf.toString('utf8');
  }
}

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';

export async function fetchText(url, { timeout = 10000, fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, {
    headers: { 'user-agent': UA, 'accept-language': 'es-UY,es;q=0.9' },
    signal: AbortSignal.timeout(timeout),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return decodeBody(await res.arrayBuffer(), res.headers.get('content-type') || '');
}
