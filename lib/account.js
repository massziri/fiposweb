import { createHash, randomBytes } from 'node:crypto';
import { mutate, query, userId } from './operations';

/*
 * Comptes FIPOSWEB Caisse / Comptabilité.
 * Deux règles décidées ici, côté serveur uniquement :
 *  - essai de 30 jours à la création, licence à vie pour le compte propriétaire ;
 *  - réinitialisation de mot de passe par jeton haché, valable 1 heure, à usage unique.
 */

export const RESET_TTL_MS = 3600000;
export const TRIAL_DAYS = 30;
const sha256 = (v) => createHash('sha256').update(String(v)).digest('hex');

export const OWNER_EMAIL = (process.env.FIPOSWEB_OWNER_EMAIL || 'mohamed-bakori@outlook.com')
  .trim()
  .toLowerCase();

export const trialEnd = (from = Date.now()) => new Date(from + TRIAL_DAYS * 86400000).toISOString();

export async function accountOf(email) {
  const id = userId(email);
  const { result } = await query(
    `*[_id=="${id}" && _type=="fiposUser"][0]{_id,email,role,product,disabled,createdAt,trialStartedAt,expiresAt,lifetime,passwordHash,resetTokenHash,resetTokenExp}`
  );
  return result || null;
}

export const isLifetime = (u) =>
  Boolean(u && (u.lifetime === true || String(u.email || '').toLowerCase() === OWNER_EMAIL));

export function expiryOf(u) {
  if (!u || isLifetime(u)) return null;
  if (u.expiresAt) return u.expiresAt;
  const anchor = Date.parse(u.trialStartedAt || u.createdAt || '') || Date.now();
  return trialEnd(anchor);
}

export function daysLeft(u) {
  const end = expiryOf(u);
  if (!end) return null;
  return Math.ceil((Date.parse(end) - Date.now()) / 86400000);
}

/* État de licence : ok / disabled / expired / missing. */
export function accessState(u) {
  if (!u) return { ok: false, reason: 'missing' };
  if (u.disabled) return { ok: false, reason: 'disabled' };
  const end = expiryOf(u);
  if (end && Date.parse(end) <= Date.now()) return { ok: false, reason: 'expired', end };
  return { ok: true, end, days: daysLeft(u), lifetime: isLifetime(u) };
}

/* Comptes créés avant l'ajout des licences : l'essai démarre au premier accès. */
export async function startTrialNow(id) {
  const now = Date.now();
  const patch = { trialStartedAt: new Date(now).toISOString(), expiresAt: trialEnd(now) };
  await mutate([{ patch: { id, set: patch } }]);
  return patch;
}

export async function createResetToken(email) {
  const user = await accountOf(email);
  if (!user || user.disabled) return null;
  const token = randomBytes(32).toString('hex');
  await mutate([
    {
      patch: {
        id: user._id,
        set: { resetTokenHash: sha256(token), resetTokenExp: new Date(Date.now() + RESET_TTL_MS).toISOString() },
      },
    },
  ]);
  return { token, user };
}

export async function consumeResetToken(email, token, passwordHash) {
  if (!/^[a-f0-9]{64}$/.test(String(token || ''))) return false;
  const user = await accountOf(email);
  if (!user || user.disabled) return false;
  if (!user.resetTokenHash || !user.resetTokenExp) return false;
  if (Date.parse(user.resetTokenExp) <= Date.now()) return false;
  if (user.resetTokenHash !== sha256(token)) return false;
  await mutate([
    { patch: { id: user._id, set: { passwordHash }, unset: ['resetTokenHash', 'resetTokenExp'] } },
  ]);
  return true;
}
