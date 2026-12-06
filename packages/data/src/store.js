import { createSeedData } from './seed.js';

export const STORAGE_KEY = 'medicore-hms-v3';
const CHANNEL_NAME = 'medicore-hms-sync-v3';
let channel;
const listeners = new Set();

function getChannel() {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data?.type !== 'STORE_UPDATED') return;
      listeners.forEach((listener) => listener(event.data.data));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('medicore:store-updated', { detail: event.data.data }));
      }
    };
  }
  return channel;
}

/** Missing keys are migrated from seed data; intentionally empty arrays stay empty. */
export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return createSeedData();
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return createSeedData();
    const seed = createSeedData();
    const migrated = { ...seed, ...saved };
    for (const [key, value] of Object.entries(seed)) {
      if (!(key in saved) || saved[key] === undefined || saved[key] === null) migrated[key] = value;
    }
    // Add newly introduced profile attributes to existing demo records without
    // replacing user edits or re-seeding intentionally emptied collections.
    for (const key of ['patients', 'staff', 'doctors', 'beds', 'medicines']) {
      if (!Array.isArray(saved[key])) continue;
      const defaults = new Map((seed[key] || []).map((row) => [row.id, row]));
      migrated[key] = saved[key].map((row) => ({ ...(defaults.get(row.id) || {}), ...row }));
    }
    return migrated;
  } catch (error) {
    console.warn('MediCore demo data could not be read; a fresh demo dataset is used.', error);
    return createSeedData();
  }
}

export function saveStore(data, { broadcast = true } = {}) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  if (broadcast) getChannel()?.postMessage({ type: 'STORE_UPDATED', data });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('medicore:store-updated', { detail: data }));
  }
}

export function subscribeStore(listener) {
  getChannel();
  listeners.add(listener);
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try { listener(JSON.parse(event.newValue)); } catch { /* Ignore malformed external writes. */ }
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export function resetStore() {
  const fresh = createSeedData();
  saveStore(fresh);
  localStorage.removeItem('medicore-react-v2');
  if (typeof window !== 'undefined') window.location.reload();
}

export function updateStore(mutator) {
  const current = loadStore();
  const next = mutator(structuredClone(current));
  saveStore(next);
  return next;
}
