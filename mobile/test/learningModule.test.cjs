const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = path => readFileSync(join(__dirname, '../src', path), 'utf8');
const source = read('screens/learning/LearningModuleScreen.js').replace(/^import .*;\r?\n/gm, '').replace('export default ', '');
const rendered = transformSync(source, {
  configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
}).code;
const helpers = ['utils/theme.js', 'utils/learning.js'].map(file => read(file).replace(/^export /gm, '')).join('\n');

function fixture({ content = {}, references, reference_search_url } = {}) {
  const slots = [], submissions = [], destinations = [], opened = [];
  let cursor, focus, reads = 0;
  const quiz = [0, 1, 2].map(id => ({ id, question: 'Question ' + id, options: ['a', 'b', 'c', 'd'] }));
  const project = { title: 'Demo API', instructions: 'Build a demo', criteria: [] };
  const attempt = { id: 5, score: 100, best_score: 100, passed: true, feedback: [] };
  const context = {
    React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    ActivityIndicator: 'ActivityIndicator', Pressable: 'Pressable', Text: 'Text', View: 'View',
    FormScreen: 'FormScreen', SectionTabs: 'SectionTabs', PrimaryButton: 'PrimaryButton', AppIcon: 'AppIcon', SkeletonDetail: 'SkeletonDetail',
    URL, Linking: { openURL: async url => opened.push(url) },
    useAuthStore: selector => selector({ user: { id: 9 } }),
    hapticSelection: () => {},
    saveCachedModule: async () => {},
    loadCachedModule: async () => null,
    StyleSheet: { create: styles => styles },
    useCallback: fn => fn, useFocusEffect: fn => { focus = fn; },
    useRef: initial => { const index = cursor++; return slots[index] ??= { current: initial }; },
    useState: initial => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; }];
    },
    api: {
      get: async () => {
        reads++;
        return { data: { title: 'HTTP', skill_id: 7, quiz, references, reference_search_url,
          content: { objectives: [], sections: [], miniProject: project, ...content }, last_attempt: attempt } };
      },
      post: async (path, body) => {
        submissions.push({ path, body });
        if (submissions.length === 1) throw new Error('Network error');
        return { data: { ...attempt, id: 6, score: 67, passed: false } };
      },
    },
  };
  const render = runInNewContext(helpers + '\n' + rendered + '\nLearningModuleScreen;', context);
  const flatten = node => Array.isArray(node) ? node.flatMap(flatten)
    : node && typeof node === 'object' ? [node, ...flatten(node.children)] : [];
  const nodes = () => {
    cursor = 0;
    return flatten(render({ route: { params: { id: 42 } }, navigation: { navigate: (...args) => destinations.push(args) } }));
  };
  nodes();
  focus();
  return {
    nodes, submissions, destinations, opened, reads: () => reads,
    tab: key => nodes().find(node => node.type === 'SectionTabs').props.onChange(key),
    button: title => nodes().find(node => node.type === 'PrimaryButton' && node.props.title === title)?.props,
    radios: () => nodes().filter(node => node.props?.accessibilityRole === 'radio').map(node => node.props),
  };
}

test('materi shows a guided practice and opens only HTTPS reference links', async () => {
  const url = 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status';
  const ui = fixture({ content: { practice: { title: 'Cek respons', steps: ['Kirim GET', 'Periksa status'], expectedResult: 'JSON muncul' } },
    references: [{ title: 'Status HTTP', publisher: 'MDN', focus: 'Bandingkan status 200 dan 404', url },
      { title: 'Invalid', publisher: 'Demo', url: 'http://example.invalid' }] });
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(ui.nodes().some(node => node.type === 'Text' && node.children.join('') === 'JSON muncul'));
  const links = ui.nodes().filter(node => node.props?.accessibilityRole === 'link');
  await links[0].props.onPress();
  await links[1].props.onPress();
  assert.deepEqual(ui.opened, [url]);
  assert.ok(ui.nodes().some(node => node.children.join('')?.includes('Tautan belum bisa dibuka')));
});

test('a stored lesson without a practice block labels a search fallback separately', async () => {
  const url = 'https://www.google.com/search?q=panduan+belajar+UX';
  const ui = fixture({ reference_search_url: url });
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(ui.nodes().some(node => node.type === 'Text' && node.children[0] === 'Pencarian web'));
  assert.ok(!ui.nodes().some(node => node.type === 'Text' && node.children[0] === 'Coba langsung'));
  await ui.nodes().find(node => node.props?.accessibilityRole === 'link').props.onPress();
  assert.deepEqual(ui.opened, [url]);
});

test('practice preserves choices across sections and retries the same submission before showing the saved response', async () => {
  const ui = fixture();
  await new Promise(resolve => setImmediate(resolve));
  ui.tab('quiz');
  assert.equal(ui.radios().length, 0, 'a previous result appears before a new attempt');
  ui.button('Ulangi latihan').onPress();
  assert.equal(ui.button('Soal berikutnya').disabled, true);
  ui.radios()[0].onPress();
  ui.button('Soal berikutnya').onPress();
  ui.tab('project');
  ui.button('Ajukan bukti mini proyek').onPress();
  assert.deepEqual(structuredClone(ui.destinations), [['PortfolioForm', { skillId: 7, suggestedTitle: 'Demo API' }]]);
  ui.tab('quiz');
  ui.button('Soal sebelumnya').onPress();
  assert.equal(ui.radios()[0].accessibilityState.checked, true);
  ui.button('Soal berikutnya').onPress();
  ui.radios()[1].onPress();
  ui.button('Soal berikutnya').onPress();
  assert.equal(ui.button('Periksa jawaban').disabled, true);
  ui.radios()[2].onPress();
  await ui.button('Periksa jawaban').onPress();
  await ui.button('Periksa jawaban').onPress();
  assert.equal(ui.submissions.length, 2);
  assert.deepEqual(ui.submissions[0], ui.submissions[1]);
  assert.equal(ui.submissions[1].path, '/ai/modules/42/assessments');
  assert.deepEqual(structuredClone(ui.submissions[1].body.answers), [0, 1, 2]);
  assert.equal(ui.reads(), 1, 'sending uses the saved result without another detail request');
  assert.ok(ui.nodes().some(node => node.type === 'Text' && node.children.join('') === '67/100'));
});
