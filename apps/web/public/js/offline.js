// Shows deixados para uso offline no navegador.
// Os dados completos (cifras, letras, ordem) ficam no Cache Storage; um índice pequeno
// no localStorage serve para saber de forma síncrona o que está salvo e atualizar a UI.
const CACHE = 'tectune-offline-v1';
const META = 'tectune-offline-v1';
const SESSION = META + ':session';

const readMeta = () => {
  try { const m = JSON.parse(localStorage.getItem(META) || '{}'); return m && typeof m === 'object' ? m : {}; }
  catch { return {}; }
};
const writeMeta = m => { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* segue: os dados continuam no Cache Storage */ } };
const cacheUrl = (scope, id) => new URL(`/__offline/${encodeURIComponent(scope)}/${encodeURIComponent(id)}`, location.origin).href;

/** Metadados do show salvo: { id, name, event_date, venue, cols, song_count, savedAt } ou null. */
export function offlineInfo(scope, id) {
  return readMeta()[scope]?.[id] || null;
}
export function offlineIsSaved(scope, id) {
  return !!offlineInfo(scope, id);
}
/** Resumos dos shows salvos neste escopo (banda ou link do show), mais recentes primeiro. */
export function offlineList(scope) {
  return Object.values(readMeta()[scope] || {}).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}
/** Último "me" salvo no aparelho, para conseguir abrir o repertório sem internet. */
export function offlineSession() {
  try { return JSON.parse(localStorage.getItem(SESSION) || 'null'); } catch { return null; }
}
export function offlineSaveSession(session) {
  try { localStorage.setItem(SESSION, JSON.stringify(session)); } catch { /* sem espaço */ }
}

/** Guarda o show inteiro (com todas as músicas) para abrir sem internet. */
export async function offlineSave(scope, setlist) {
  if (!('caches' in globalThis)) throw new Error('Este navegador não suporta uso offline');
  const cache = await caches.open(CACHE);
  const savedAt = Date.now();
  const body = JSON.stringify({ savedAt, setlist });
  await cache.put(cacheUrl(scope, setlist.id), new Response(body, { headers: { 'content-type': 'application/json' } }));
  const meta = readMeta();
  if (!meta[scope]) meta[scope] = {};
  meta[scope][setlist.id] = {
    id: setlist.id, name: setlist.name || '', event_date: setlist.event_date || null,
    venue: setlist.venue || null, cols: setlist.cols ?? 4,
    song_count: Array.isArray(setlist.songs) ? setlist.songs.length : 0, savedAt,
  };
  writeMeta(meta);
  return savedAt;
}

/** Devolve o show salvo (ou null se não existir / o cache foi limpo). */
export async function offlineLoad(scope, id) {
  if (!('caches' in globalThis)) return null;
  try {
    const cache = await caches.open(CACHE);
    const res = await cache.match(cacheUrl(scope, id));
    if (!res) return null;
    const data = await res.json();
    return data?.setlist || null;
  } catch { return null; }
}

export async function offlineRemove(scope, id) {
  if ('caches' in globalThis) {
    try { const cache = await caches.open(CACHE); await cache.delete(cacheUrl(scope, id)); } catch { /* ignora */ }
  }
  const meta = readMeta();
  if (meta[scope]) {
    delete meta[scope][id];
    if (!Object.keys(meta[scope]).length) delete meta[scope];
    writeMeta(meta);
  }
}

/** Limpa tudo (ao sair da conta): dados, índice e sessão offline. */
export async function offlineClearAll() {
  if ('caches' in globalThis) { try { await caches.delete(CACHE); } catch { /* ignora */ } }
  try { localStorage.removeItem(META); localStorage.removeItem(SESSION); } catch { /* ignora */ }
}
