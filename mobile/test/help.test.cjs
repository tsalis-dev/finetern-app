const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, '../src/utils/help.js'), 'utf8');
const helpQuestions = runInNewContext(`${source.replace(/^export /gm, '')}\nhelpQuestions`);
const list = (user, query = '') => structuredClone(helpQuestions(user, query));
const approved = role => ({ role, canUseApp: true });

test('approved users see their own questions and role-specific feature shortcuts', () => {
  const examples = [
    ['siswa', 'match', ['StudentRoot', { screen: 'Eksplorasi', params: { view: 'vacancies' } }]],
    ['sekolah', 'review-work', ['SchoolRoot', { screen: 'Karya', params: { reviewStatus: 'pending' } }]],
    ['industri', 'publish', ['VacancyForm']],
  ];
  for (const [role, id, destination] of examples) {
    const questions = list(approved(role));
    assert.equal(questions[0].id, id);
    assert.deepEqual(questions[0].action.destination, destination);
    const otherRoleQuestions = examples.filter(([otherRole]) => otherRole !== role);
    assert.ok(otherRoleQuestions.every(([, otherId]) => !questions.some(item => item.id === otherId)));
    assert.deepEqual(questions.find(item => item.id === 'activity').action.destination, ['Activity']);
  }
});

test('guests get sign-in help without opening authenticated destinations', () => {
  const questions = list(null);
  assert.deepEqual(questions.map(item => item.id), ['login', 'forgot-password', 'role']);
  assert.ok(questions.every(item => !item.action));
  assert.deepEqual(list(null, '91%'), []);
});

test('pending accounts can open account features but cannot open role workflows', () => {
  for (const [role, roleQuestion] of [['siswa', 'match'], ['sekolah', 'review-work'], ['industri', 'publish']]) {
    const questions = list({ role, canUseApp: false });
    assert.equal(questions[0].id, 'verification');
    assert.deepEqual(questions[0].action, { label: 'Buka Status verifikasi', destination: ['Pending'], returnToRoot: true });
    assert.deepEqual(questions.find(item => item.id === 'password').action.destination, ['ChangePassword']);
    assert.equal(questions.find(item => item.id === roleQuestion).action, undefined);
  }
});

test('search matches multiple terms in any order and handles no results', () => {
  assert.deepEqual(list(approved('siswa'), '  MELAMAR 91% ').map(item => item.id), ['match']);
  assert.deepEqual(list(approved('industri'), 'unduh BUKTI').map(item => item.id), ['evidence']);
  assert.deepEqual(list(approved('sekolah'), 'xyz123'), []);
});
