const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

function setup() {
  const store = new Map([['other_key', 'keep']]);
  const AsyncStorage = {
    getItem: async key => store.get(key) ?? null,
    setItem: async (key, value) => { store.set(key, value); },
    getAllKeys: async () => Array.from(store.keys()),
    multiRemove: async keys => { for (const key of keys) store.delete(key); },
  };
  const source = readFileSync(join(__dirname, '../src/utils/learningCache.js'), 'utf8')
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/^export /gm, '');
  const api = runInNewContext(`${source}\n;({ saveCachedModule, loadCachedModule, clearLearningCache })`, { AsyncStorage });
  return { ...api, store };
}

test('offline learning cache stores up to 10 ready modules per account and clears on logout', async () => {
  const { saveCachedModule, loadCachedModule, clearLearningCache, store } = setup();

  // Non-ready module is ignored
  await saveCachedModule(7, { id: 1, generation_status: 'generating', content: null });
  assert.equal(await loadCachedModule(7, 1), null);

  // Store 12 modules -> only latest 10 retained
  for (let id = 1; id <= 12; id++) {
    await saveCachedModule(7, {
      id,
      title: `Modul ${id}`,
      skill_id: 2,
      nama_skill: 'REST API',
      generation_status: 'ready',
      content: { objectives: ['Belajar'], sections: [], miniProject: { title: 'Mini', instructions: 'Buat', criteria: [] } },
      quiz: [],
    });
  }
  assert.equal(await loadCachedModule(7, 1), null);
  assert.equal(await loadCachedModule(7, 2), null);
  const cached12 = await loadCachedModule(7, 12);
  assert.equal(cached12.title, 'Modul 12');

  // Account isolation
  assert.equal(await loadCachedModule(8, 12), null);

  // Clear removes only learning cache keys
  await clearLearningCache();
  assert.equal(await loadCachedModule(7, 12), null);
  assert.equal(store.get('other_key'), 'keep');
});
