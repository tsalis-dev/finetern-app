const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

function loadToastStore() {
  const source = readFileSync(join(__dirname, '../src/store/useToastStore.js'), 'utf8')
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/^export /gm, '');
  const haptics = [];
  const timers = new Map();
  let nextTimerId = 1;
  const create = initializer => {
    let state;
    const set = partial => {
      const patch = typeof partial === 'function' ? partial(state) : partial;
      state = { ...state, ...patch };
    };
    state = initializer(set, () => state);
    return { getState: () => state };
  };
  const exports = runInNewContext(
    `${source}\n;({ useToastStore, showToast, hideToast })`,
    {
      create,
      hapticNotify: type => haptics.push(type),
      setTimeout: (fn, ms) => {
        const id = nextTimerId++;
        timers.set(id, { fn, ms });
        return id;
      },
      clearTimeout: id => { timers.delete(id); },
    },
  );
  return { ...exports, haptics, timers };
}

test('showToast displays message, triggers semantic haptics, and auto-dismisses', () => {
  const { useToastStore, showToast, haptics, timers } = loadToastStore();
  showToast('  Lamaran berhasil dikirim.  ', { tone: 'success', duration: 2000 });
  assert.equal(useToastStore.getState().toast.message, 'Lamaran berhasil dikirim.');
  assert.equal(useToastStore.getState().toast.tone, 'success');
  assert.deepEqual(haptics, ['success']);
  assert.equal(timers.size, 1);

  const [timer] = timers.values();
  assert.equal(timer.ms, 2000);
  timer.fn();
  assert.equal(useToastStore.getState().toast, null);
});

test('a newer toast cancels the previous auto-dismiss timer and supports manual hide', () => {
  const { useToastStore, showToast, hideToast, haptics, timers } = loadToastStore();
  showToast('Disimpan.', { tone: 'success', haptic: false });
  assert.deepEqual(haptics, []);
  const firstId = [...timers.keys()][0];

  showToast('Terjadi kesalahan.', { tone: 'error' });
  assert.equal(timers.has(firstId), false);
  assert.equal(useToastStore.getState().toast.message, 'Terjadi kesalahan.');
  assert.deepEqual(haptics, ['error']);

  hideToast();
  assert.equal(useToastStore.getState().toast, null);
  assert.equal(timers.size, 0);
});
