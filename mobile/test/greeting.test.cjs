const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, '../src/utils/greeting.js'), 'utf8').replace(/^export /gm, '');
const { getTimeGreeting, formatPersonalGreeting } = runInNewContext(
  `${source}\n;({ getTimeGreeting, formatPersonalGreeting })`,
  {},
);

const atHour = hour => new Date(2026, 11, 5, hour, 30, 0);

test('getTimeGreeting returns Indonesian greeting matching local hour ranges', () => {
  assert.equal(getTimeGreeting(atHour(6)), 'Selamat pagi');
  assert.equal(getTimeGreeting(atHour(10)), 'Selamat pagi');
  assert.equal(getTimeGreeting(atHour(12)), 'Selamat siang');
  assert.equal(getTimeGreeting(atHour(16)), 'Selamat sore');
  assert.equal(getTimeGreeting(atHour(20)), 'Selamat malam');
  assert.equal(getTimeGreeting(atHour(2)), 'Selamat malam');
});

test('formatPersonalGreeting extracts first name and falls back cleanly', () => {
  assert.equal(formatPersonalGreeting('Budi Santoso', 'Siswa', atHour(8)), 'Selamat pagi, Budi.');
  assert.equal(formatPersonalGreeting('   ', 'Guru', atHour(14)), 'Selamat siang, Guru.');
  assert.equal(formatPersonalGreeting(null, 'Siswa', atHour(19)), 'Selamat malam, Siswa.');
});
