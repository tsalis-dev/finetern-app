const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

test('Wave 5: admin password reset revokes old sessions and activity read-all marks all visible items', async () => {
  const database = `finetern_w5_test_${randomBytes(6).toString('hex')}`;
  const host = process.env.TEST_DB_HOST || process.env.DB_HOST || 'localhost';
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(host));
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.TEST_DB_PORT || process.env.DB_PORT) || 3306,
    user: process.env.TEST_DB_USER || process.env.DB_USER || 'root',
    password: process.env.TEST_DB_PASS ?? process.env.DB_PASS ?? '',
    multipleStatements: true,
  });
  let server, pool, created = false;
  try {
    await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    created = true;
    await connection.query(`USE \`${database}\``);
    const schema = (await fs.readFile(path.join(__dirname, '../../database/schema.sql'), 'utf8'))
      .replace(/^CREATE DATABASE IF NOT EXISTS finetern_db[^;]*;\s*/m, '')
      .replace(/^USE finetern_db;\s*/m, '');
    await connection.query(schema);

    process.env.DB_NAME = database;
    process.env.DB_HOST = host;
    process.env.DB_PORT = String(process.env.TEST_DB_PORT || process.env.DB_PORT || 3306);
    process.env.DB_USER = process.env.TEST_DB_USER || process.env.DB_USER || 'root';
    process.env.DB_PASS = process.env.TEST_DB_PASS ?? process.env.DB_PASS ?? '';
    process.env.JWT_SECRET = randomBytes(48).toString('hex');
    process.env.JWT_EXPIRES_IN = '1h';

    pool = require('../src/config/db').pool;
    const app = require('../src/app');
    server = await new Promise(resolve => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (url, method = 'GET', body, token) => {
      const response = await fetch(base + url, {
        method,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: response.status, ...(await response.json()) };
    };

    const password = 'test-password-123';
    const [adminRow] = await connection.execute('INSERT INTO users (email,password,role) VALUES (?,?,?)', [
      'admin@example.invalid', await bcrypt.hash(password, 10), 'admin',
    ]);
    const admin = (await call('/auth/login', 'POST', { email: 'admin@example.invalid', password })).data;

    // Register industry -> admin requests revision -> industry gets an unread verification activity
    const ind = (await call('/auth/register', 'POST', {
      role: 'industri', email: 'hr@example.invalid', password, passwordConfirmation: password,
      nama: 'HRD', companyName: 'PT Reset', sektor: 'IT', kota: 'Bandung', nomorRegistrasi: 'NIB-W5', contactPhone: '0812',
    })).data;
    const indReq = ind.user.verification.find(r => r.industri_id).id;
    assert.equal((await call(`/verification/${indReq}/review`, 'POST', { status: 'needs_revision', note: 'Lengkapi berkas' }, admin.token)).status, 200);

    // Unread before read-all
    assert.equal((await call('/activity/unread', 'GET', null, ind.token)).data.hasUnread, true);
    const marked = await call('/activity/read-all', 'POST', {}, ind.token);
    assert.equal(marked.status, 200);
    assert.equal(marked.data.marked, 1);
    assert.equal((await call('/activity/unread', 'GET', null, ind.token)).data.hasUnread, false);
    // Repeat read-all is idempotent
    assert.equal((await call('/activity/read-all', 'POST', {}, ind.token)).data.marked, 0);

    // Admin cannot reset another admin account
    assert.equal((await call(`/admin/accounts/${adminRow.insertId}/reset-password`, 'POST', { note: 'Coba' }, admin.token)).status, 404);
    // Non-admin cannot call reset-password
    assert.equal((await call(`/admin/accounts/${ind.user.id}/reset-password`, 'POST', { note: 'Coba' }, ind.token)).status, 403);

    // Admin resets industry password -> old token invalidated, new temporary password works!
    const reset = await call(`/admin/accounts/${ind.user.id}/reset-password`, 'POST', { note: 'Permintaan lupa sandi terverifikasi' }, admin.token);
    assert.equal(reset.status, 200);
    assert.ok(reset.data.temporaryPassword.length >= 12);

    assert.equal((await call('/profile/me', 'GET', null, ind.token)).status, 401);
    const relogin = await call('/auth/login', 'POST', { email: 'hr@example.invalid', password: reset.data.temporaryPassword });
    assert.equal(relogin.status, 200);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool) await pool.end();
    if (created) await connection.query(`DROP DATABASE \`${database}\``);
    await connection.end();
  }
});
