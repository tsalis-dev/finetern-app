const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = path => readFileSync(join(__dirname, '../src', path), 'utf8');
const detail = read('screens/portfolio/PortfolioDetailScreen.js').replace(/^import .*;\r?\n/gm, '').replace('export default ', '');
const helpers = ['utils/theme.js', 'utils/portfolio.js'].map(file => read(file).replace(/^export /gm, '')).join('\n');
const { code } = transformSync(detail, {
  configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
});

async function fixture({ conflict = false, role = 'sekolah' } = {}) {
  const slots = [], posts = [];
  let cursor, focus, alert;
  let data = {
    title: 'Integrasi API', nama_lengkap: 'Siswa Demo', nama_skill: 'REST API', kelas: 'XII',
    deskripsi: 'Implementasi aplikasi', status_verifikasi: 'pending', revision_number: 2,
    has_evidence: true, can_review: role === 'sekolah', history: [],
  };
  const context = {
    React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    ...Object.fromEntries(['ActivityIndicator', 'Pressable', 'Text', 'View', 'FormScreen', 'PrimaryButton', 'CustomInput', 'SectionTabs', 'AppIcon', 'SkeletonDetail'].map(type => [type, type])),
    Alert: { alert: (title, message, actions) => { alert = { title, message, actions }; } },
    StyleSheet: { create: styles => styles },
    useAuthStore: readRole => readRole({ role }),
    useCallback: fn => fn,
    useFocusEffect: fn => { focus = fn; },
    useRef: initial => { const index = cursor++; return slots[index] ??= { current: initial }; },
    useState: initial => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    api: {
      get: async () => {
        if (data.status_verifikasi !== 'pending') throw new Error('Gagal memuat ulang');
        return { data };
      },
      post: async (path, body) => {
        posts.push(structuredClone({ path, body }));
        if (conflict && posts.length === 1) {
          data = { ...data, revision_number: 3 };
          throw { status: 409, message: 'Karya sudah diperbarui. Muat ulang sebelum memeriksa.' };
        }
        data = { ...data, status_verifikasi: body.status, can_review: false };
        return { data: { status_verifikasi: body.status, assessed_proficiency: body.proficiency ?? null } };
      },
    },
  };
  const render = runInNewContext(`${helpers}\n${code}\nPortfolioDetailScreen;`, context);
  const flatten = node => Array.isArray(node) ? node.flatMap(flatten)
    : node && typeof node === 'object' ? [node, ...flatten(node.children)] : [];
  const nodes = () => {
    cursor = 0;
    return flatten(render({ route: { params: { id: 17 } }, navigation: { isFocused: () => true } }));
  };
  nodes();
  focus();
  await new Promise(resolve => setImmediate(resolve));
  return {
    posts, alert: () => alert,
    button: title => nodes().find(node => node.type === 'PrimaryButton' && node.props.title === title)?.props,
    field: label => nodes().find(node => node.type === 'CustomInput' && node.props.label.startsWith(label))?.props,
    tab: key => nodes().find(node => node.type === 'SectionTabs').props.onChange(key),
    radio: index => nodes().filter(node => node.props?.accessibilityRole === 'radio')[index].props,
    hasText: text => nodes().some(node => node.type === 'Text' && node.children.join('') === text),
  };
}

test('teacher reads evidence first, scores only approvals and confirms one decision for the reviewed version', async () => {
  const ui = await fixture();
  assert.ok(ui.button('Buka bukti berkas'));
  assert.equal(ui.field('Catatan'), undefined);
  ui.button('Beri penilaian').onPress();
  assert.equal(ui.button('Buka bukti berkas'), undefined);
  assert.equal(ui.button('Simpan keputusan'), undefined);
  ui.radio(0).onPress();
  ui.field('Catatan').onChangeText(' Lengkapi penjelasan pengujian. ');
  ui.field('Nilai').onChangeText('85');
  ui.tab('evidence');
  ui.tab('review');
  assert.equal(ui.field('Nilai').value, '85');
  ui.radio(1).onPress();
  assert.equal(ui.field('Nilai'), undefined);
  ui.button('Simpan keputusan').onPress();
  assert.match(ui.alert().message, /Versi 2 · Perlu perbaikan/);
  assert.equal(ui.alert().actions[0].style, 'cancel');
  assert.deepEqual(ui.posts, []);
  const save = ui.alert().actions[1].onPress;
  await Promise.all([save(), save()]);
  assert.deepEqual(ui.posts, [{ path: '/portfolios/17/review', body: { status: 'revision', note: 'Lengkapi penjelasan pengujian.', version: 2 } }]);
  assert.ok(ui.hasText('Hasil pemeriksaan tersimpan.'));
  assert.ok(ui.hasText('Perlu perbaikan'));
  assert.equal(ui.button('Beri penilaian'), undefined);
});

test('a changed work version requires a new inspection before the teacher can save', async () => {
  const ui = await fixture({ conflict: true });
  ui.button('Beri penilaian').onPress();
  ui.radio(2).onPress();
  ui.field('Catatan').onChangeText('Bukti tidak sesuai pengajuan.');
  ui.button('Simpan keputusan').onPress();
  await ui.alert().actions[1].onPress();
  assert.equal(ui.hasText('Hasil pemeriksaan tersimpan.'), false);
  assert.equal(ui.button('Beri penilaian'), undefined);
  await ui.button('Coba muat ulang').onPress();
  assert.ok(ui.hasText('Versi 3'));
  ui.button('Beri penilaian').onPress();
  ui.radio(0).onPress();
  assert.equal(ui.field('Catatan').value, '');
  ui.field('Catatan').onChangeText('Bukti sudah sesuai.');
  ui.field('Nilai').onChangeText('90');
  ui.button('Simpan keputusan').onPress();
  await ui.alert().actions[1].onPress();
  assert.deepEqual(ui.posts[1].body, { status: 'approved', note: 'Bukti sudah sesuai.', version: 3, proficiency: 90 });
});

test('students still open their own pending work and can edit it', async () => {
  const ui = await fixture({ role: 'siswa' });
  assert.ok(ui.button('Ubah pengajuan'));
  assert.ok(ui.button('Buka bukti berkas'));
  assert.equal(ui.button('Beri penilaian'), undefined);
});
