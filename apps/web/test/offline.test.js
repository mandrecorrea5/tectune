// Cache dos shows deixados offline (módulo do navegador, testado aqui com Cache Storage simulado).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

class FakeCache {
  constructor() { this.map = new Map(); }
  key(req) { return typeof req === 'string' ? req : req.url; }
  async put(req, res) { this.map.set(this.key(req), res); }
  async match(req) { const hit = this.map.get(this.key(req)); return hit ? hit.clone() : undefined; }
  async delete(req) { return this.map.delete(this.key(req)); }
  async keys() { return [...this.map.keys()].map(url => new Request(url)); }
}

function fakeStorage() {
  const data = new Map();
  return {
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  };
}

test('show offline: salva, lista, carrega e remove por escopo', async () => {
  const stores = new Map();
  const prev = { caches: globalThis.caches, localStorage: globalThis.localStorage, location: globalThis.location };
  globalThis.caches = {
    async open(name) { if (!stores.has(name)) stores.set(name, new FakeCache()); return stores.get(name); },
    async delete(name) { return stores.delete(name); },
  };
  globalThis.localStorage = fakeStorage();
  globalThis.location = { origin: 'https://tectune.test' };

  try {
    const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'offline.js'), 'utf8');
    const O = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const scope = 'band:band-1';
    const show = {
      id: 'setlist-1', name: 'Show de teste', event_date: '2026-12-18', cols: 4,
      songs: [{ id: 'song-1', content: 'título: Uma' }, { id: 'song-2', content: 'título: Duas' }],
    };

    assert.equal(O.offlineIsSaved(scope, show.id), false);
    await O.offlineSave(scope, show);
    assert.equal(O.offlineIsSaved(scope, show.id), true);
    assert.deepEqual(O.offlineList(scope).map(x => [x.id, x.song_count]), [[show.id, 2]]);

    const loaded = await O.offlineLoad(scope, show.id);
    assert.equal(loaded.name, show.name);
    assert.deepEqual(loaded.songs.map(s => s.id), ['song-1', 'song-2']);
    assert.equal(await O.offlineLoad('band:band-2', show.id), null, 'não mistura bandas');
    assert.equal(await O.offlineLoad('link:outro-link', show.id), null, 'não mistura link do show');

    await O.offlineRemove(scope, show.id);
    assert.equal(O.offlineIsSaved(scope, show.id), false);
    assert.equal(await O.offlineLoad(scope, show.id), null);
    assert.deepEqual(O.offlineList(scope), []);

    O.offlineSaveSession({ token: 'tok', me: { user: { name: 'Teste' } } });
    assert.equal(O.offlineSession().token, 'tok');
    await O.offlineClearAll();
    assert.equal(O.offlineSession(), null);
    assert.equal(await O.offlineLoad(scope, show.id), null);
  } finally {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
