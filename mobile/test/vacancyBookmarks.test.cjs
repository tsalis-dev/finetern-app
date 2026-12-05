const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = file => readFileSync(join(__dirname, '../src', file), 'utf8');
const compile = file => transformSync(read(file).replace(/^import .*;\r?\n/gm, '').replace('export default ', ''), {
  configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
}).code;

test('the saved list waits for writes, shows current vacancy status and removes a bookmark in place', async () => {
  const source = read('api/vacancyBookmarks.js').replace(/^import .*;\r?\n/gm, '').replace(/^export /gm, '');
  const helpers = ['utils/theme.js', 'utils/recruitment.js'].map(file => read(file).replace(/^export /gm, '')).join('\n');
  const item = { id: 41, title: 'Magang', status_aktif: false, bookmarked: false,
    matching: { match_rate: 80, application_id: 12 } };
  const calls = [];
  const slots = [];
  let focus, finish, index;
  const api = {
    put: path => new Promise(resolve => { calls.push(['PUT', path]); finish = resolve; }),
    get: async path => {
      calls.push(['GET', path]);
      return { data: { items: item.bookmarked ? [item] : [] } };
    },
    delete: async path => {
      calls.push(['DELETE', path]);
      item.bookmarked = false;
      return { data: { bookmarked: false } };
    },
  };
  const { VacancyListScreen, writeVacancyBookmark } = runInNewContext(`${helpers}\n${source}\n${compile('components/common/VacancyListScreen.js')}
    ;({ VacancyListScreen, writeVacancyBookmark })`, {
    api, React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    ...Object.fromEntries(['SafeAreaView', 'FlatList', 'ScrollView', 'View', 'Text', 'Pressable', 'AppIcon', 'VacancyBookmarkButton', 'CompanyAvatar', 'MatchBadge', 'EmptyState', 'FilterBottomSheet', 'PrimaryButton', 'SkeletonList'].map(name => [name, name])),
    showToast: () => {},
    hapticSelection: () => {},
    countActiveVacancyFilters: ({ workMode = '', eligibleOnly = false, sort = 'latest' } = {}) => (workMode ? 1 : 0) + (eligibleOnly ? 1 : 0) + (sort && sort !== 'latest' ? 1 : 0),
    StyleSheet: { create: styles => styles }, useCallback: fn => fn, useFocusEffect: fn => { focus = fn; },
    useRef: initial => slots[index++] ??= { current: initial },
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], next => { slots[slot] = typeof next === 'function' ? next(slots[slot]) : next; }];
    },
  });
  const list = () => {
    index = 0;
    return VacancyListScreen({ navigation: {}, embedded: true, savedOnly: true }).children.find(child => child?.type === 'FlatList').props;
  };
  const saving = writeVacancyBookmark(item.id, true);
  assert.equal(writeVacancyBookmark(item.id, true), saving);
  list();
  focus();
  assert.deepEqual(calls, [['PUT', '/vacancies/41/bookmark']]);
  item.bookmarked = true;
  finish({ data: { bookmarked: true } });
  await saving;
  await new Promise(resolve => setImmediate(resolve));
  const props = list();
  const row = props.renderItem({ item: props.data[0] });
  assert.match(JSON.stringify(row), /Ditutup/);
  await row.children.find(child => child.type === 'VacancyBookmarkButton').props.onPress();
  assert.equal(list().data.length, 0);
  assert.deepEqual(calls.slice(1), [['GET', '/vacancies/saved'], ['DELETE', '/vacancies/41/bookmark']]);
});

test('countActiveVacancyFilters counts active workMode, eligibleOnly, and non-default sort accurately', () => {
  const source = read('components/common/FilterBottomSheet.js')
    .replace(/^import .*;\r?\n/gm, '')
    .replace(/^export default /gm, '')
    .replace(/^export /gm, '');
  const helpers = read('utils/theme.js').replace(/^export /gm, '');
  const compiled = transformSync(source, {
    configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
  }).code;
  const { countActiveVacancyFilters } = runInNewContext(
    `${helpers}\n${compiled}\n;({ countActiveVacancyFilters })`,
    {
      React: { createElement: () => null },
      StyleSheet: { create: v => v, absoluteFill: {}, absoluteFillObject: {}, hairlineWidth: 1 },
      Animated: { View: 'Animated.View' },
      Modal: 'Modal', Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View',
      AppIcon: 'AppIcon', PrimaryButton: 'PrimaryButton',
      useSafeAreaInsets: () => ({ bottom: 0 }), useReduceMotion: () => false, hapticSelection: () => {},
    },
  );
  assert.equal(countActiveVacancyFilters({}), 0);
  assert.equal(countActiveVacancyFilters({ workMode: '', eligibleOnly: false, sort: 'latest' }), 0);
  assert.equal(countActiveVacancyFilters({ workMode: 'hybrid', eligibleOnly: false, sort: 'latest' }), 1);
  assert.equal(countActiveVacancyFilters({ workMode: 'wfh', eligibleOnly: true, sort: 'match' }), 3);
});
