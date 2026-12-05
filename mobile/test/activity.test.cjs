const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = file => readFileSync(join(__dirname, '../src', file), 'utf8');
const theme = read('utils/theme.js').replace(/^export /gm, '');
const compile = file => transformSync(read(file).replace(/^import .*;\r?\n/gm, '').replace('export default ', ''), {
  configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
}).code;
const screen = compile('screens/activity/ActivityScreen.js');
const button = compile('components/common/ActivityButton.js');

function fixture(code, component, api) {
  const slots = [];
  const destinations = [];
  let index, focus, refresh;
  const appState = { currentState: 'active', addEventListener: () => ({ remove() {} }) };
  const context = {
    AbortController, AppState: appState, api,
    React: { createElement: (type, props, ...children) => ({ type, props, children }) },
    ...Object.fromEntries(['FlatList', 'Pressable', 'Text', 'View', 'SafeAreaView', 'ScreenHeader', 'AppIcon', 'PrimaryButton', 'EmptyState', 'SkeletonList'].map(name => [name, name])),
    showToast: () => {},
    StyleSheet: { create: styles => styles },
    useCallback: fn => fn,
    useFocusEffect: fn => { focus = fn; },
    useRef: value => slots[index++] ??= { current: value },
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
    },
    setInterval: fn => { refresh = fn; },
    clearInterval: () => { refresh = null; },
  };
  const Component = runInNewContext(`${theme}\n${code}\n${component};`, context);
  const render = () => {
    index = 0;
    return Component({ navigation: { navigate: (...args) => destinations.push(structuredClone(args)) } });
  };
  render();
  const leave = focus();
  return { render, refresh: () => refresh(), leave, destinations };
}

const waitForRender = () => new Promise(resolve => setImmediate(resolve));
const item = (source, action) => ({
  source, action, event_id: 23, target_id: 42, read_at: null, title: 'Catatan demo',
  occurred_at: '2026-12-05T07:30:00.000Z',
});

test('an open activity screen shows a new teacher decision and marks it read before opening the specific work', async () => {
  let items = [];
  const requests = [];
  const ui = fixture(screen, 'ActivityScreen', {
    get: async () => ({ data: { items, nextCursor: null } }),
    patch: async url => { requests.push(url); },
  });
  await waitForRender();
  const list = () => ui.render().children.find(child => child.type === 'FlatList').props;
  assert.equal(list().data.length, 0);
  items = [item('portfolio', 'revision')];
  ui.refresh();
  await waitForRender();
  const row = list().renderItem({ item: list().data[0] }).props;
  assert.match(row.accessibilityLabel, /Belum dibaca\. Karyamu perlu diperbaiki/);
  await Promise.all([row.onPress(), row.onPress()]);
  assert.deepEqual(requests, ['/activity/portfolio/23/read']);
  assert.deepEqual(ui.destinations, [['PortfolioDetail', { id: 42 }]]);
  ui.leave();
});

test('application and verification activities open the correct detail even when already read', async () => {
  for (const [source, action, route] of [['application', 'submitted', 'ApplicationDetail'], ['verification', 'approved', 'VerificationDetail']]) {
    const data = { ...item(source, action), read_at: '2026-12-05T08:30:00.000Z' };
    const ui = fixture(screen, 'ActivityScreen', {
      get: async () => ({ data: { items: [data], nextCursor: null } }),
      patch: async () => assert.fail('An already-read event needs no extra write.'),
    });
    await waitForRender();
    const list = ui.render().children.find(child => child.type === 'FlatList').props;
    await list.renderItem({ item: list.data[0] }).props.onPress();
    assert.deepEqual(ui.destinations, [[route, { id: 42 }]]);
    ui.leave();
  }
});

test('a focused home updates its activity indicator when the server reports unread events', async () => {
  let hasUnread = false;
  const ui = fixture(button, 'ActivityButton', {
    get: async url => {
      assert.equal(url, '/activity/unread');
      return { data: { hasUnread } };
    },
  });
  await waitForRender();
  assert.equal(ui.render().props.accessibilityLabel, 'Aktivitas');
  hasUnread = true;
  await ui.refresh();
  assert.equal(ui.render().props.accessibilityLabel, 'Aktivitas, ada pembaruan belum dibaca');
  ui.render().props.onPress();
  assert.deepEqual(ui.destinations, [['Activity']]);
  ui.leave();
});
