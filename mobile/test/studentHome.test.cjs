const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, '../src/utils/studentHome.js'), 'utf8');
const { getStudentNextStep, getStudentReadiness } = runInNewContext(
  source.replace(/^export /gm, '') + '\n;({ getStudentNextStep, getStudentReadiness });',
);
const route = (portfolio, modules) => structuredClone(getStudentNextStep(portfolio, modules).destination);
const portfolio = { items: [], summary: { total: 3, revision: 0 } };
const lesson = { id: 1, generation_status: 'ready', progress: { passed: false } };

test('a work that needs changes takes priority over a learning module', () => {
  const works = {
    items: [{ id: 4, legacy: true, status_verifikasi: 'revision' }, { id: 5, status_verifikasi: 'revision' }],
    summary: { total: 3, revision: 1 },
  };
  assert.deepEqual(route(works, [lesson]), ['PortfolioDetail', { id: 5 }]);
  assert.deepEqual(route({ ...works, items: [] }, [lesson]), ['PortofolioTab', { view: 'projects', workStatus: 'revision' }]);
});

test('only ready modules with a quiz that has not passed become the next step', () => {
  const modules = [
    { ...lesson, id: 4, generation_status: 'generating' },
    { ...lesson, id: 3, generation_status: 'failed' },
    { ...lesson, id: 2, progress: { passed: true } },
    lesson,
  ];
  assert.deepEqual(route(portfolio, modules), ['LearningModule', { id: 1 }]);
  assert.deepEqual(route(portfolio, modules.slice(0, -1)), ['Eksplorasi', { view: 'vacancies' }]);
});

test('first-work guidance requires a confirmed empty portfolio', () => {
  assert.deepEqual(route({ ...portfolio, summary: { total: 0, revision: 0 } }, []), ['PortfolioForm']);
  assert.deepEqual(route(null, []), ['Eksplorasi', { view: 'vacancies' }]);
  assert.deepEqual(route(null, [lesson]), ['LearningModule', { id: 1 }]);
});

test('getStudentReadiness counts profile, portfolio, and validated skill milestones out of 3', () => {
  assert.equal(getStudentReadiness({ profile: {} }, { summary: { total: 0 }, skills: [] }).completed, 0);
  assert.equal(getStudentReadiness({ profile: { biodata: 'Suka desain UI' } }, { summary: { total: 0 }, skills: [] }).completed, 1);
  assert.equal(getStudentReadiness({ profile: { photo_revision: 2 } }, { summary: { total: 1 }, skills: [] }).completed, 2);
  const ready = getStudentReadiness({ profile: { biodata: 'Siap magang' } }, { summary: { total: 2 }, skills: [{ id: 1 }] });
  assert.equal(ready.completed, 3);
  assert.equal(ready.total, 3);
  assert.match(ready.label, /Siap melamar/);
});
