// Extraction des données d'un document comptable scanné (facture, reçu, relevé, avoir).
// Fonction pure partagée entre le navigateur (import photo) et les tests Node.

function toCents(intPart, decPart) {
  const int = parseInt(String(intPart).replace(/[\s\u00a0]/g, ''), 10) || 0;
  const frac = ((decPart || '') + '00').slice(0, 2);
  return int * 100 + parseInt(frac, 10);
}

const RATES = [0, 7, 10, 14, 20];
const nearestRate = (r) => (Number.isFinite(r) ? RATES.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)) : null);

// Montants : partie entière avec groupes de milliers séparés par espace, décimale
// à la française (57,16), devise capturée (DH, Dhs, MAD).
const MONEY = /(\d{1,3}(?:[ \u00a0]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?:\s*(dhs?\b|mad\b))?/gi;
// Retire dates et longues séquences de chiffres (n° de pièce, téléphone, compteur)
// pour qu'elles ne soient jamais prises pour des montants.
const clean = (line) => ' ' + line
  .replace(/\d{1,2}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{2,4}/g, ' ')
  .replace(/\d{7,}/g, ' ') + ' ';

function lineAmounts(line) {
  const out = [];
  for (const m of clean(line).matchAll(MONEY)) {
    if (!m[1]) continue;
    out.push({ cents: toCents(m[1], m[2]), currency: Boolean(m[3]) });
  }
  return out;
}

export function parseReceipt(text) {
  const raw = String(text || '');
  const upper = raw.toUpperCase();
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let ht = null, tva = null, ttc = null, lastTotal = null, received = null, rate = null;
  const currencyCents = [];

  let kind = 'invoice';
  if (/\bAVOIR\b/.test(upper)) kind = 'avoir';
  else if (/RELEV[ÉE]|BANCAIRE|VIREMENT/.test(upper)) kind = 'bank';
  else if (/RE[ÇC]U|TICKET/.test(upper)) kind = 'purchase';
  else if (/FOURNISSEUR|ACHAT/.test(upper)) kind = 'purchase';
  else if (/FACTURE/.test(upper)) kind = /CONSOMMATION|\bEAU\b|ASSAINISSEMENT|ÉLECTRIC|ELECTRIC|\bGAZ\b|LYDEC|REDAL|AMENDIS|ONEE|\bONE\b/.test(upper) ? 'purchase' : 'invoice';

  for (const line of lines) {
    const l = ' ' + line.toLowerCase() + ' ';
    const amounts = lineAmounts(line);
    for (const a of amounts) if (a.currency) currencyCents.push(a.cents);
    if (!amounts.length) continue;
    // Sur une ligne « TVA 20 % : 9,53 DH », le montant suivi d'une devise gagne
    // toujours sur le taux (« 20 % »).
    const withCur = amounts.filter(a => a.currency);
    const picked = (withCur.length ? withCur[withCur.length - 1] : amounts[amounts.length - 1]).cents;
    let cat = null;
    if (/net\s*à\s*payer|net a payer|à\s*payer|a\s*payer|total\s*ttc|montant\s*ttc|\(ttc\)/.test(l)) cat = 'ttc';
    else if (/tva/.test(l)) cat = 'tva';
    else if (/\bht\b/.test(l)) cat = 'ht';
    else if (/virement|versement/.test(l)) cat = 'received';
    else if (/solde/.test(l)) cat = null;
    else if (/total|montant|net\b/.test(l)) cat = 'total';
    if (!cat) continue;
    if (cat === 'tva') {
      if (tva == null) tva = picked;
      const r = (l.match(/(\d{1,2})\s*%/) || [])[1];
      if (r != null && rate == null) rate = nearestRate(parseInt(r, 10));
    }
    else if (cat === 'ttc') ttc = picked;
    else if (cat === 'ht') ht = picked;
    else if (cat === 'received') received = picked;
    else lastTotal = picked;
  }

  if (rate == null && tva != null && ht) rate = nearestRate(Math.round((tva / ht) * 100));
  ttc = ttc ?? (kind === 'bank' ? received : null) ?? lastTotal ?? (currencyCents.length ? Math.max(...currencyCents) : 0);
  if (tva != null && ht != null && ttc != null && ht + tva !== ttc) tva = ttc - ht;
  if (tva == null && ht != null && ttc != null) tva = ttc - ht;
  if (ht == null && ttc != null && tva != null && tva < ttc) ht = ttc - tva;
  // Impossible de décomposer HT / TVA : le montant lu est gardé tel quel (pas de TVA inventée).
  if (ht == null && tva == null && ttc != null) { ht = ttc; tva = 0; rate = 0; }
  if (tva != null && ttc != null && tva >= ttc) tva = Math.round(ttc * (rate ?? 20) / (100 + (rate ?? 20)));
  if (rate == null) rate = 20;

  const num = (upper.match(/(?:N[°ºO]\s*|FACTURE\s*|AVOIR\s*|RE[ÇC]U\s*)[:# ]*([A-Z]{0,4}[-/ ]?\d{2,6}(?:[-/]\d{1,4})?)/) || [])[1] || '';
  const named = (key) => { const m = upper.match(new RegExp(key + '\\s*[:.]\\s*([A-ZÀ-Ÿ][^\\n]{2,60})')); return m ? m[1].trim().replace(/\s{2,}/g, ' ') : ''; };
  let supplier = named('FOURNISSEUR') || named('CLIENT') || '';
  if (!supplier) { const first = lines.find(l => /[A-Za-zÀ-ž]{3,}/.test(l)); supplier = first ? first.replace(/^[\s\-–—*]+/, '').slice(0, 60) : ''; }
  const dateM = (raw.match(/(\d{2})[\/\-.](\d{2})[\/\-.](\d{4})/) || (raw.match(/(20\d{2})-(\d{2})-(\d{2})/) ? [null, ...raw.match(/(20\d{2})-(\d{2})-(\d{2})/).slice(1).reverse()] : null));
  const date = dateM ? `${dateM[3]}-${dateM[2]}-${dateM[1]}` : '';

  return { kind, supplier: supplier.slice(0, 60), clientName: named('CLIENT').slice(0, 60), invoiceNumber: num, date, netCents: ht, taxCents: tva, totalCents: ttc || 0, rate: rate ?? 20 };
}
