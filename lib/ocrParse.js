// Extraction des données d'un document comptable scanné (facture, reçu, relevé, avoir).
// Fonction pure partagée entre le navigateur (import photo) et les tests Node.

function toCents(raw) {
  if (raw == null) return 0;
  let s = String(raw).replace(/\s|\u00a0/g, '');
  if (!s) return 0;
  const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
  if (lastComma === -1 && lastDot === -1) return parseInt(s.replace(/[^\d]/g, ''), 10) || 0;
  const dec = lastDot > lastComma ? '.' : ',';
  const cut = Math.max(lastComma, lastDot);
  const int = s.slice(0, cut).replace(/[^\d]/g, '') || '0';
  const frac = (s.slice(cut + 1).replace(/[^\d]/g, '') + '00').slice(0, 2);
  return parseInt(int, 10) * 100 + parseInt(frac, 10);
}

const RATES = [0, 7, 10, 14, 20];
const nearestRate = (r) => (Number.isFinite(r) ? RATES.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)) : null);

export function parseReceipt(text) {
  const upper = String(text || '').toUpperCase();
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let ht = null, tva = null, ttc = null, lastTotal = null, received = null, rate = null, kind = 'invoice';

  if (/\bAVOIR\b/.test(upper)) kind = 'avoir';
  else if (/RELEV[ÉE]|BANCAIRE|VIREMENT/.test(upper)) kind = 'bank';
  else if (/RE[ÇC]U|TICKET/.test(upper)) kind = 'purchase';
  else if (/FOURNISSEUR|ACHAT/.test(upper)) kind = 'purchase';
  else if (/FACTURE/.test(upper)) kind = 'invoice';

  for (const line of lines) {
    const l = line.toLowerCase();
    const m = l.match(/([\d][\d\s.,]{2,})[^\d]*$/);
    if (!m) continue;
    const val = toCents(m[1]);
    if (/ttc|à payer|a payer/.test(l)) ttc = val;
    else if (/tva/.test(l)) { if (tva == null) tva = val; const r = (l.match(/(\d{1,2})\s*%/) || [])[1]; if (r != null && rate == null) rate = nearestRate(parseInt(r, 10)); }
    else if (/\bht\b/.test(l)) ht = val;
    else if (/virement|versement/.test(l)) received = val;
    else if (/solde/.test(l)) { /* ignore */ }
    else if (/total|montant|net/.test(l)) lastTotal = val;
  }

  ttc = ttc ?? (kind === 'bank' ? received : null) ?? lastTotal;
  const allMoney = lines.map(l => (l.match(/([\d][\d\s.,]{2,})[^\d]*$/) || [])[1]).filter(Boolean).map(toCents);
  if (ttc == null) ttc = allMoney.length ? Math.max(...allMoney) : 0;
  if (tva == null && ht != null && ttc != null) tva = ttc - ht;
  if (ht == null && ttc != null && tva != null) ht = ttc - tva;
  if (rate == null && ht && tva) rate = nearestRate(Math.round((tva / ht) * 100));
  if (rate == null) rate = 20;

  const num = (upper.match(/(?:N[°ºO]\s*|FACTURE\s*|AVOIR\s*|RE[ÇC]U\s*)[:# ]*([A-Z]{0,4}[-/ ]?\d{2,6}(?:[-/]\d{1,4})?)/) || [])[1] || '';
  const named = (key) => { const m = upper.match(new RegExp(key + '\\s*[:.]\\s*([A-ZÀ-Ÿ][^\\n]{2,60})')); return m ? m[1].trim().replace(/\s{2,}/g, ' ') : ''; };
  let supplier = named('FOURNISSEUR') || named('CLIENT') || '';
  if (!supplier) { const first = lines.find(l => /[A-Za-zÀ-ž]{3,}/.test(l)); supplier = first ? first.replace(/^[\s\-–—*]+/, '').slice(0, 60) : ''; }
  const dateM = (String(text).match(/(\d{2})[\/\-.](\d{2})[\/\-.](\d{4})/) || (String(text).match(/(20\d{2})-(\d{2})-(\d{2})/) ? [null, ...String(text).match(/(20\d{2})-(\d{2})-(\d{2})/).slice(1).reverse()] : null));
  const date = dateM ? `${dateM[3]}-${dateM[2]}-${dateM[1]}` : '';

  return { kind, supplier: supplier.slice(0, 60), clientName: named('CLIENT').slice(0, 60), invoiceNumber: num, date, netCents: ht, taxCents: tva, totalCents: ttc, rate: rate ?? 20 };
}
