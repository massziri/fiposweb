import { query, mutate } from '../operations';
import { buildSeed } from './seed';

const STATE_ID = 'fipos-leadpulse-state';

/* L'état LeadPulse est un document Sanity unique (workspace JSON).
   Lecture : cache mémoire court ; écriture : createOrReplace. */
let cache = null;
let cachedAt = 0;
const TTL = 4000;

export async function loadState() {
  if (cache && Date.now() - cachedAt < TTL) return cache;
  let state = null;
  try {
    const { result } = await query(`*[_id=="${STATE_ID}"][0]{data}`);
    state = result?.data || null;
  } catch {
    state = null;
  }
  if (!state || !Array.isArray(state.prospects)) {
    state = buildSeed();
    await saveState(state);
  }
  cache = state;
  cachedAt = Date.now();
  return state;
}

export async function saveState(state) {
  cache = state;
  cachedAt = Date.now();
  await mutate([{ createOrReplace: { _id: STATE_ID, _type: 'fiposLeadPulse', updatedAt: new Date().toISOString(), data: state } }]);
  return state;
}

export const nextId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
