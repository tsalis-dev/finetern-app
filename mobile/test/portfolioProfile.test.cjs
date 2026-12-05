const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = file => readFileSync(join(__dirname, '../src', file), 'utf8');
const theme = read('utils/theme.js').replace(/^export /gm, '');
const compile = file => transformSync(read(file).replace(/^import .*;\r?\n/gm, '').replace(/^export (?:default )?/gm, ''), {
  configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
}).code;
const flush = () => new Promise(resolve => setImmediate(resolve));
const flatten = node => Array.isArray(node) ? node.flatMap(flatten)
  : node && typeof node === 'object' ? [node, ...flatten(node.children)] : [];
const button = (nodes, title) => nodes.find(node => node.type === 'PrimaryButton' && node.props.title === title)?.props;

function fixture(file, component, options = {}) {
  const slots = [], destinations = [];
  let index, focus;
  const names = ['ActivityIndicator', 'Alert', 'Image', 'Pressable', 'ScrollView', 'FlatList', 'SafeAreaView', 'View', 'Text', 'AppIcon',
    'PrimaryButton', 'FormScreen', 'PortfolioProfileHero', 'ProfileWorkCard', 'ScreenHeader', 'StudentAvatar', 'SettingsButton', 'MatchBadge', 'EmptyState', 'SkeletonList', 'SkeletonDetail'];
  const context = {
    AbortController, StyleSheet: { create: styles => styles },
    React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    ...Object.fromEntries(names.map(name => [name, name])),
    useCallback: fn => fn, useEffect: fn => { fn(); }, useFocusEffect: fn => { focus = fn; },
    useRef: value => slots[index++] ??= { current: value },
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], next => { slots[slot] = typeof next === 'function' ? next(slots[slot]) : next; }];
    },
    ...options,
  };
  const Screen = runInNewContext(`${theme}\n${compile(file)}\n${component};`, context);
  const render = props => {
    index = 0;
    return flatten(Screen({ route: { params: { id: 11 } }, navigation: {
      navigate: (...args) => destinations.push(structuredClone(args)), goBack: () => destinations.push(['back']),
    }, ...props }));
  };
  return { render, focus: () => focus(), destinations };
}

test('student profile opens approved, graded portfolio work and keeps its account actions', async () => {
  const calls = [];
  const work = { id: 5, title: 'Katalog', status_verifikasi: 'approved', reviewed_by: 4, assessed_proficiency: 85 };
  const ui = fixture('screens/student/StudentProfileScreen.js', 'StudentProfileScreen', {
    useAuthStore: select => select({ user: { profile: { nama_lengkap: 'Siswa Demo', nisn: '123' }, email: 'siswa@example.invalid' } }),
    api: { get: async (path, config) => {
      calls.push([path, config.params.workStatus]);
      return { data: { summary: { approved: 1 }, skills: [], items: [work, { ...work, id: 8, reviewed_by: null },
        { ...work, id: 9, legacy: true }, { ...work, id: 10, status_verifikasi: 'revision' }] } };
    } },
  });
  ui.render();
  ui.focus();
  await flush();
  const nodes = ui.render();
  assert.deepEqual(calls, [['/portfolios/mine', 'approved']]);
  assert.equal(nodes.filter(node => node.type === 'ProfileWorkCard').length, 1);
  nodes.find(node => node.type === 'ProfileWorkCard').props.onPress();
  button(nodes, 'Edit profil').onPress();
  assert.ok(nodes.some(node => node.type === 'SettingsButton'));
  assert.ok(nodes.some(node => node.children.includes('siswa@example.invalid')));
  assert.deepEqual(ui.destinations, [['PortfolioDetail', { id: 5 }], ['StudentProfileEdit']]);
});

test('industry applicant cards link directly to a preview only when sharing is allowed', () => {
  const ui = fixture('components/common/ApplicationListScreen.js', 'IndustryApplicationCard', {
    applicationStatuses: { pending: 'Menunggu', withdrawn: 'Ditarik' },
  });
  const item = { id: 11, profile: { nama_lengkap: 'Siswa Demo', sekolah: 'SMK Demo' }, vacancy: { title: 'Frontend' },
    status_lamaran: 'pending', applied_at: '2026-12-05T00:00:00Z', match_rate: 95 };
  const available = ui.render({ item: { ...item, can_view_evidence: true } });
  button(available, 'Lihat profil').onPress();
  available.find(node => node.props?.accessibilityHint === 'Buka rincian lamaran').props.onPress();
  const withdrawn = ui.render({ item: { ...item, can_view_evidence: false, status_lamaran: 'withdrawn' } });
  assert.equal(button(withdrawn, 'Lihat profil'), undefined);
  assert.ok(!withdrawn.some(node => node.children.includes(item.profile.nama_lengkap)));
  assert.deepEqual(ui.destinations, [['CandidateProfile', { id: 11 }], ['ApplicationDetail', { id: 11 }]]);
});

test('the preview reads the application grant and opens only its shared proof', async () => {
  const work = { id: 33, portfolio_id: 5, title: 'Katalog', has_evidence: true, evidence_type: 'pdf' };
  let data = { profile: { nama_lengkap: 'Siswa Demo', email: 'siswa@example.invalid', biodata: 'Fokus UI mobile.', has_photo: true }, vacancy: { title: 'Frontend' },
    shared_portfolios: [work], can_view_evidence: true };
  const reads = [], downloads = [], photoCalls = [];
  const ui = fixture('screens/industry/CandidateProfileScreen.js', 'CandidateProfileScreen', {
    api: { get: async path => { photoCalls.push(path); return { data: 'data:image/png;base64,AA==' }; } },
    useApplicationDetail: id => { reads.push(id); return { data, run: task => task() }; },
    openApplicationEvidence: (appId, proofId, type, preview) => downloads.push([appId, proofId, type, typeof preview]),
  });
  let nodes = ui.render();
  await flush();
  assert.equal(nodes.find(node => node.type === 'PortfolioProfileHero').props.profile.nama_lengkap, 'Siswa Demo');
  assert.ok(nodes.some(node => node.children.includes('Fokus UI mobile.')));
  assert.deepEqual(photoCalls, ['/applications/11/photo']);
  button(nodes, 'Buka bukti berkas').onPress();
  button(nodes, 'Lihat rincian lamaran').onPress();
  data = { ...data, can_view_evidence: false };
  nodes = ui.render();
  assert.ok(!nodes.some(node => node.type === 'PortfolioProfileHero' || node.type === 'ProfileWorkCard'));
  assert.equal(button(nodes, 'Buka bukti berkas'), undefined);
  assert.deepEqual(downloads, [[11, 33, 'pdf', 'function']]);
  assert.deepEqual(reads, [11, 11]);
  assert.deepEqual(photoCalls, ['/applications/11/photo']);
  assert.deepEqual(ui.destinations, [['ApplicationDetail', { id: 11 }]]);
});
