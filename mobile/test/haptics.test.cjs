const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

function loadHaptics(os = 'android', overrides = {}) {
  const source = readFileSync(join(__dirname, '../src/utils/haptics.js'), 'utf8')
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/^export /gm, '');
  const calls = [];
  const Haptics = {
    ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
    NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
    selectionAsync: async () => { calls.push(['selection']); },
    impactAsync: async style => { calls.push(['impact', style]); },
    notificationAsync: async type => { calls.push(['notify', type]); },
    ...overrides,
  };
  const exports = runInNewContext(
    `${source}\n;({ hapticSelection, hapticImpact, hapticNotify })`,
    { Platform: { OS: os }, Haptics },
  );
  return { ...exports, calls };
}

test('haptics dispatches selection, impact, and notification feedback on native platforms', () => {
  const { hapticSelection, hapticImpact, hapticNotify, calls } = loadHaptics('android');
  hapticSelection();
  hapticImpact('light');
  hapticImpact('medium');
  hapticImpact('heavy');
  hapticNotify('success');
  hapticNotify('error');
  assert.deepEqual(calls, [
    ['selection'],
    ['impact', 'light'],
    ['impact', 'medium'],
    ['impact', 'heavy'],
    ['notify', 'success'],
    ['notify', 'error'],
  ]);
});

test('haptics silently skips web platform and catches native errors without throwing', () => {
  const web = loadHaptics('web');
  web.hapticSelection();
  web.hapticImpact('medium');
  web.hapticNotify('success');
  assert.deepEqual(web.calls, []);

  const failing = loadHaptics('ios', {
    selectionAsync: () => Promise.reject(new Error('unsupported')),
    impactAsync: () => { throw new Error('unavailable'); },
  });
  assert.doesNotThrow(() => {
    failing.hapticSelection();
    failing.hapticImpact('light');
  });
});
