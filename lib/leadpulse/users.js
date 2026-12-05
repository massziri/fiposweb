import { createHash } from 'node:crypto';
import { query, mutate } from '../operations';

/* Comptes LeadPulse stockés dans Sanity (dataset privé, jamais côté client).
   _id déterministe dérivé de l'e-mail pour éviter les doublons. */
export const lpUserId = (email) =>
  'fipos-lp-user-' + createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex').slice(0, 32);

export async function getUserById(id) {
  try {
    const { result } = await query(`*[_type=="fiposLpUser" && _id=="${id}"][0]{_id,name,email,role,disabled,createdAt,passwordHash}`);
    return result || null;
  } catch {
    return null;
  }
}

export const getUserByEmail = (email) => getUserById(lpUserId(email));

export async function countUsers() {
  try {
    const { result } = await query('count(*[_type=="fiposLpUser"])');
    return Number(result) || 0;
  } catch {
    return -1;
  }
}

export async function listUsers() {
  try {
    const { result } = await query('*[_type=="fiposLpUser"]|order(createdAt asc){_id,name,email,role,disabled,createdAt}');
    return result || [];
  } catch {
    return [];
  }
}

export const publicUser = (u) => ({ id: u._id || u.id, name: u.name, email: u.email, role: u.role, disabled: Boolean(u.disabled) });

export async function createUser({ name, email, passwordHash, role }) {
  const id = lpUserId(email);
  const doc = {
    _id: id,
    _type: 'fiposLpUser',
    name,
    email: String(email).trim().toLowerCase(),
    passwordHash,
    role,
    disabled: false,
    createdAt: new Date().toISOString(),
  };
  await mutate([{ createOrReplace: doc }]);
  return { id, ...doc };
}

export async function patchUser(id, patch) {
  await mutate([{ patch: { id, set: patch } }]);
}

export async function deleteUser(id) {
  await mutate([{ delete: id }]);
}
