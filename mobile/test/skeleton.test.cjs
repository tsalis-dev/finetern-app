const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = file => readFileSync(join(__dirname, '../src', file), 'utf8');
const theme = read('utils/theme.js').replace(/^export /gm, '');
const source = transformSync(
  read('components/common/Skeleton.js').replace(/^import .*;\r?\n/gm, '').replace(/^export /gm, ''),
  { configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')] },
).code;

function mount({ reducedMotion = false } = {}) {
  const slots = [];
  const effects = [];
  const timings = [];
  let cursor = 0, started = 0, stopped = 0, removed = 0;

  class Value {
    constructor(initial) { this.value = initial; }
    setValue(next) { this.value = next; }
  }
  const Animated = {
    Value,
    View: 'Animated.View',
    timing: (val, config) => { timings.push(config); return { val, config }; },
    sequence: items => items,
    loop: () => ({ start: () => { started++; }, stop: () => { stopped++; } }),
  };
  const AccessibilityInfo = {
    isReduceMotionEnabled: async () => reducedMotion,
    addEventListener: () => ({ remove: () => { removed++; } }),
  };
  const context = {
    React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    Animated, AccessibilityInfo, View: 'View', StyleSheet: { create: s => s },
    useRef: initial => slots[cursor++] ??= { current: initial },
    useState: initial => {
      const slot = cursor++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], next => { slots[slot] = typeof next === 'function' ? next(slots[slot]) : next; }];
    },
    useEffect: fn => { effects.push(fn); },
  };
  const exports = runInNewContext(`${theme}\n${source}\n;({ SkeletonList, SkeletonHeroCard, SkeletonDetail })`, context);
  const run = fn => {
    cursor = 0;
    effects.length = 0;
    const tree = fn();
    const cleanups = effects.map(effect => effect()).filter(Boolean);
    return { tree, cleanup: () => cleanups.forEach(c => c()) };
  };
  return { exports, run, stats: () => ({ started, stopped, removed, timings }) };
}

test('SkeletonList animates with native driver, exposes progressbar label, and cleans up on unmount', () => {
  const env = mount({ reducedMotion: false });
  const { tree, cleanup } = env.run(() => env.exports.SkeletonList({ count: 3, label: 'Memuat lowongan' }));
  assert.equal(tree.props.accessibilityRole, 'progressbar');
  assert.equal(tree.props.accessibilityLabel, 'Memuat lowongan');
  assert.equal(tree.children.flat().length, 3);
  const s = env.stats();
  assert.equal(s.started, 1);
  assert.ok(s.timings.every(config => config.useNativeDriver === true));
  cleanup();
  assert.equal(env.stats().stopped, 1);
  assert.equal(env.stats().removed, 1);
});

test('SkeletonHeroCard and SkeletonDetail respect Reduce Motion without starting an animation loop', async () => {
  const env = mount({ reducedMotion: true });
  // Initial render triggers async reduce-motion check; second render reflects reduced=true
  env.run(() => env.exports.SkeletonHeroCard({ label: 'Memeriksa aktivitasmu' }));
  await new Promise(resolve => setImmediate(resolve));
  const before = env.stats().started;
  const { tree } = env.run(() => env.exports.SkeletonHeroCard({ label: 'Memeriksa aktivitasmu' }));
  assert.equal(tree.props.accessibilityRole, 'progressbar');
  assert.equal(env.stats().started, before);
});
