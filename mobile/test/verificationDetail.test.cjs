const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { transformSync } = require('@babel/core');

const read = path => readFileSync(join(__dirname, '../src', path), 'utf8');
const screen = read('screens/auth/VerificationDetailScreen.js').replace(/^import .*;\r?\n/gm, '').replace('export default ', '');
const labels = read('screens/auth/VerificationStatusScreen.js').match(/^export const statusLabels.*$/m)[0].replace('export ', '');
const theme = read('utils/theme.js').replace(/^export /gm, '');
const { code } = transformSync(screen, {
  configFile: false, babelrc: false, plugins: [require.resolve('@babel/plugin-transform-react-jsx')],
});

async function verification({ conflict = false, own = false } = {}) {
  const slots = [], posts = [];
  let cursor, load, dialog;
  let data = {
    title: 'Raka Demo', applicant_user_id: 7, applicant_email: 'raka@example.invalid', status: 'pending',
    kind: 'student', student_name: 'Raka Demo', student_class: 'XI', related_school: 'Sekolah Demo',
    review_event_id: 11, history: [], can_review: !own,
  };
  const context = {
    React: { createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'fragment' },
    ...Object.fromEntries(['ActivityIndicator', 'Text', 'View', 'Pressable', 'FormScreen', 'SectionTabs', 'PrimaryButton', 'CustomInput', 'AppIcon'].map(type => [type, type])),
    Alert: { alert: (title, message, actions) => { dialog = { title, message, actions }; } },
    StyleSheet: { create: styles => styles },
    useEffect: callback => { load = callback; },
    useCallback: callback => callback,
    useRef: initial => { const index = cursor++; return slots[index] ??= { current: initial }; },
    useState: initial => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; }];
    },
    useAuthStore: readUser => readUser({ user: { id: own ? 7 : 3 } }),
    api: {
      get: async () => {
        if (data.status !== 'pending') throw new Error('Gagal memuat riwayat');
        return { data };
      },
      post: async (path, body) => {
        posts.push(structuredClone({ path, body }));
        if (conflict && posts.length === 1) {
          data = { ...data, student_class: 'XII', review_event_id: 12 };
          throw { status: 409, message: 'Data pengajuan sudah berubah. Muat ulang dan periksa data terbaru.' };
        }
        data = { ...data, status: body.status, can_review: false };
        return { data: { id: 19, status: data.status } };
      },
    },
  };
  const render = runInNewContext(`${labels}\n${theme}\n${code}\nVerificationDetailScreen;`, context);
  const flatten = node => Array.isArray(node) ? node.flatMap(flatten)
    : node && typeof node === 'object' ? [node, ...flatten(node.children)] : [];
  const nodes = () => {
    cursor = 0;
    return flatten(render({ route: { params: { id: 19 } }, navigation: {} }));
  };
  nodes();
  load();
  await new Promise(resolve => setImmediate(resolve));
  return {
    posts, dialog: () => dialog,
    button: title => nodes().find(node => node.type === 'PrimaryButton' && node.props.title === title)?.props,
    field: label => nodes().find(node => node.type === 'CustomInput' && node.props.label.startsWith(label))?.props,
    radio: index => nodes().filter(node => node.props?.accessibilityRole === 'radio')[index].props,
    tab: key => nodes().find(node => node.type === 'SectionTabs').props.onChange(key),
    hasText: value => nodes().some(node => node.type === 'Text' && node.children.join('') === value),
  };
}

test('reviewer checks identity first, then sends a single decision after confirming the applicant and outcome', async () => {
  const ui = await verification();
  assert.ok(ui.hasText('XI'));
  assert.equal(ui.field('Catatan'), undefined);
  ui.button('Periksa pengajuan').onPress();
  ui.radio(1).onPress();
  ui.button('Simpan keputusan').onPress();
  assert.ok(ui.hasText('Isi catatan pemeriksaan untuk pengaju.'));
  ui.field('Catatan').onChangeText(' Cocokkan kelas. ');
  ui.tab('identity');
  ui.tab('decision');
  assert.equal(ui.field('Catatan').value, ' Cocokkan kelas. ');
  ui.button('Simpan keputusan').onPress();
  assert.match(ui.dialog().message, /Raka Demo · Siswa\nPerlu perbaikan/);
  assert.equal(ui.dialog().actions[0].style, 'cancel');
  assert.deepEqual(ui.posts, []);
  const save = ui.dialog().actions[1].onPress;
  await Promise.all([save(), save()]);
  assert.deepEqual(ui.posts, [{ path: '/verification/19/review', body: { status: 'needs_revision', note: 'Cocokkan kelas.', expectedEventId: 11 } }]);
  assert.ok(ui.hasText('Keputusan verifikasi tersimpan.'));
  assert.ok(ui.hasText('Perlu perbaikan'));
  assert.ok(ui.hasText('Cocokkan kelas.'));
  assert.equal(ui.button('Periksa pengajuan'), undefined);
});

test('a conflict clears the old decision and the owner can still edit their application', async () => {
  const ui = await verification({ conflict: true });
  ui.button('Periksa pengajuan').onPress();
  ui.radio(0).onPress();
  ui.field('Catatan').onChangeText('Sudah sesuai.');
  ui.button('Simpan keputusan').onPress();
  await ui.dialog().actions[1].onPress();
  assert.equal(ui.button('Periksa pengajuan'), undefined);
  assert.equal(ui.hasText('Keputusan verifikasi tersimpan.'), false);
  await ui.button('Muat ulang rincian').onPress();
  assert.ok(ui.hasText('XII'));
  ui.button('Periksa pengajuan').onPress();
  ui.radio(0).onPress();
  assert.equal(ui.field('Catatan').value, '');
  const applicant = await verification({ own: true });
  assert.equal(applicant.field('Kelas').value, 'XI');
  assert.ok(applicant.button('Simpan dan ajukan pemeriksaan'));
  assert.equal(applicant.button('Periksa pengajuan'), undefined);
});
