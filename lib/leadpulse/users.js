import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { query, mutate } from '../operations';

/* Comptes LeadPulse stockés dans Sanity (dataset privé, jamais côté client).
   _id déterministe dérivé de l'e-mail pour éviter les doublons. */
export const lpUserId = (email) =>
  'fipos-lp-user-' + createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 32);

export async function getUserById(id) {
  if (!/^fipos-lp-user-[a-f0-9]{32}$/.test(id || "")) return null;
  try {
    const { result } = await query(`*[_type=="fiposLpUser" && _id=="${id}"][0]{_id,name,email,role,disabled,createdAt,passwordHash,workspace,ownerId,expiresAt,deletedAt,resetTokenHash,resetTokenExp}`);
    return result || null;
  } catch {
    return null;
  }
}

export const getUserByEmail = (email) => getUserById(lpUserId(email));


export function ownerId() {
  const email = process.env.LEADPULSE_SUPERADMIN_EMAIL?.trim();
  return email ? lpUserId(email) : null;
}
export const workspaceOf = (u) => u.workspace || 'legacy';
export const trialEnd = (date = Date.now()) => new Date(date + 30 * 86400000).toISOString();
export const expiryOf = (u) => u.expiresAt || trialEnd(Date.parse(u.createdAt || '') || Date.UTC(2026,11,6));
export const isOwner = (u) => Boolean(u && u.role === "admin" && (u._id || u.id) === ownerId());
export async function listUsers(workspace) {
  if (!workspace || !/^(legacy|[a-f0-9-]{36})$/.test(workspace)) throw new Error('Invalid workspace');
  const filter = workspace === 'legacy' ? '!defined(workspace) || workspace == "legacy"' : `workspace == ${JSON.stringify(workspace)}`;
  const { result } = await query(`*[_type=="fiposLpUser" && (${filter}) && !defined(deletedAt)]|order(createdAt asc){_id,name,email,role,disabled,createdAt}`);
  return result || [];
}
export async function listLicenses() {
  const { result } = await query('*[_type=="fiposLpUser"]|order(createdAt desc)[0...500]{_id,name,email,role,createdAt,expiresAt,lastIp,lastLoginAt,deletedAt,disabled,ownerId,workspace}');
  return result.map(u => ({...u, lifetime:isOwner(u), expiresAt:isOwner(u) ? null : expiryOf(u)}));
}

export const publicUser = (u) => ({ id: u._id || u.id, name: u.name, email: u.email, role: u.role, disabled: Boolean(u.disabled) });

export async function createUser({ name, email, passwordHash, role, workspace, ownerId, lastIp }) {
  const id = lpUserId(email);
  const doc = {
    _id: id,
    _type: 'fiposLpUser',
    name,
    email: String(email).trim().toLowerCase(),
    passwordHash,
    role,
    disabled: false,
    workspace,
    ...(ownerId ? {ownerId} : {}),
    ...(lastIp ? {lastIp} : {}),
    expiresAt: trialEnd(),
    createdAt: new Date().toISOString(),
  };
  await mutate([{ create: doc }]);
  return { id, ...doc };
}

export async function patchUser(id, patch) {
  await mutate([{ patch: { id, set: patch } }]);
}

export async function deleteUser(id) {
  await mutate([{ patch: { id, set:{disabled:true, deletedAt:new Date().toISOString()}, unset:["passwordHash", "lastIp", "lastLoginAt"] } }]);
}

/* Réinitialisation de mot de passe : jeton à usage unique, haché, valable 1 h. */
export const RESET_TTL_MS = 3600000;
const sha256 = (v) => createHash('sha256').update(String(v)).digest('hex');

export async function createResetToken(email) {
  const user = await getUserByEmail(email);
  if (!user || user.deletedAt) return null;
  const token = randomBytes(32).toString('hex');
  await mutate([{ patch: { id: user._id, set: { resetTokenHash: sha256(token), resetTokenExp: new Date(Date.now() + RESET_TTL_MS).toISOString() } } }]);
  return { token, user };
}

export async function consumeResetToken(email, token, passwordHash) {
  const user = await getUserByEmail(email);
  if (!user || user.deletedAt || typeof user.resetTokenHash !== 'string') return false;
  const hash = sha256(token);
  const ok = user.resetTokenHash.length === hash.length
    && timingSafeEqual(Buffer.from(user.resetTokenHash), Buffer.from(hash));
  if (!ok || !(Date.parse(user.resetTokenExp || '') > Date.now())) return false;
  await mutate([{ patch: { id: user._id, set: { passwordHash }, unset: ['resetTokenHash', 'resetTokenExp'] } }]);
  return true;
}
