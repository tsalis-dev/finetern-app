const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, '../src/utils/studentHome.js'), 'utf8');
const getStudentNextStep = runInNewContext(source.replace(/^export /m, '') + '\ngetStudentNextStep;');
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
