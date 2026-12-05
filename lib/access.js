import { query, readSession, sessionCookie, userId } from './operations';

const KITCHEN_ID = /^fipos-user-[a-f0-9]{32}$/;
export const productOf = (value) => (value === 'comptabilite' ? 'comptabilite' : value === 'both' ? 'both' : 'caisse');
export const productLabel = (value) =>
  value === 'comptabilite' ? 'FIPOSWEB Comptabilité' : 'FIPOSWEB Caisse';

/*
 * access() lit la session, recharge le compte dans Sanity (source de vérité :
 * un changement de produit ou une désactivation prend effet immédiatement)
 * puis, si `required` est fourni, renvoie { ...profil, denied: true } quand le
 * compte n'appartient pas à ce logiciel. Le refus est donc décidé côté serveur.
 */
export async function access(cookies, required) {
  const session = readSession(cookies.get(sessionCookie)?.value);
  if (!session) return null;
  const id = userId(session.email);
  let result;
  try {
    ({ result } = await query(
      `*[_id=="${id}" && _type=="fiposUser"][0]{role,teamOwner,disabled,product}`
    ));
  } catch {
    return null;
  }
  if (!result || result.disabled) return null;
  let profile;
  if (result.role === 'kitchen') {
    if (!KITCHEN_ID.test(result.teamOwner || '')) return null;
    profile = { id, owner: result.teamOwner, role: 'kitchen', product: 'caisse' };
  } else if (result.role == null || result.role === 'manager') {
    profile = { id, owner: id, role: 'manager', product: productOf(result.product) };
  } else {
    return null;
  }
  if (required && profile.product !== 'both' && profile.product !== required) return { ...profile, denied: true };
  return profile;
}

export const deniedMessage = (product) =>
  product === 'comptabilite'
    ? 'Ce compte n’a pas accès à FIPOSWEB Comptabilité.'
    : 'Ce compte n’a pas accès à FIPOSWEB Caisse.';

export const sameOrigin = (req) =>
  req.headers.get('origin') === req.nextUrl.origin &&
  req.headers.get('content-type')?.startsWith('application/json');
