const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = file => readFileSync(join(__dirname, '../src', file), 'utf8');
const screen = transformSync(
  read('screens/recruitment/VacancyDetailScreen.js').replace(/^import .*;\r?\n/gm, '').replace('export default ', ''),
  { configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')] },
).code;
const helpers = ['utils/recruitment.js', 'utils/theme.js'].map(file => read(file).replace(/^export /gm, '')).join('\n');

function fixture(vacancy) {
  const slots = [];
  const alerts = [], sends = [], destinations = [];
  let index, focus;
  const navigation = { isFocused: () => true, replace: (...args) => destinations.push(args) };
  const context = {
    React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    Text: 'Text', View: 'View', Pressable: 'Pressable', ActivityIndicator: 'ActivityIndicator',
    FormScreen: 'FormScreen', PrimaryButton: 'PrimaryButton', AppIcon: 'AppIcon',
    StyleSheet: { create: styles => styles },
    Alert: { alert: (...args) => alerts.push(args) },
    useAuthStore: select => select({ role: 'siswa' }),
    useCallback: callback => callback,
    useFocusEffect: callback => { focus = callback; },
    useState: initial => {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
    },
    useRef: initial => {
      const slot = index++;
      return slots[slot] ??= { current: initial };
    },
    api: {
      get: async () => ({ data: vacancy }),
      post: async (path, body) => { sends.push([path, body]); return { data: { id: 5 } }; },
    },
  };
  const render = runInNewContext(helpers + '\n' + screen + '\nVacancyDetailScreen;', context);
  const flatten = node => Array.isArray(node) ? node.flatMap(flatten)
    : node && typeof node === 'object' ? [node, ...flatten(node.children)] : [];
  const nodes = () => {
    index = 0;
    return flatten(render({ route: { params: { id: 42 } }, navigation }));
  };
  const button = title => nodes().find(node => node.type === 'PrimaryButton' && node.props.title === title)?.props;
  const checkbox = () => nodes().find(node => node.props?.accessibilityRole === 'checkbox')?.props;
  nodes();
  focus();
  return { button, checkbox, alerts, sends, destinations };
}

test('an eligible student sends only after opening the form, opting in and confirming', async () => {
  const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const ui = fixture({ title: 'Intern', status_aktif: true, tenggat_waktu: tomorrow, remaining_quota: 1, revision_number: 3,
    matching: { valid: true, eligible: true, can_apply: true, match_rate: 100, minimum_match: 80, requirements: [] } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ui.checkbox(), undefined);
  ui.button('Lamar lowongan').onPress();
  assert.equal(ui.checkbox().accessibilityState.checked, false);
  assert.equal(ui.button('Kirim lamaran').disabled, true);
  ui.checkbox().onPress();
  ui.button('Batalkan pengisian').onPress();
  ui.button('Lamar lowongan').onPress();
  assert.equal(ui.checkbox().accessibilityState.checked, false);
  ui.checkbox().onPress();
  ui.button('Kirim lamaran').onPress();
  assert.equal(ui.alerts.length, 1);
  assert.equal(ui.sends.length, 0);
  const confirm = ui.alerts[0][2].find(action => action.text === 'Kirim lamaran');
  await confirm.onPress();
  assert.deepEqual(structuredClone(ui.sends), [['/vacancies/42/apply', { version: 3, shareConsent: true }]]);
  assert.deepEqual(structuredClone(ui.destinations), [['ApplicationDetail', { id: 5 }]]);
});
