const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

test('production skill seeding, admin skills CRUD, health redaction, and legacy uploads removal', async t => {
  const database = `finetern_admin_test_${randomBytes(6).toString('hex')}`;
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
    process.env.TRUST_PROXY = '1';

    pool = require('../src/config/db').pool;
    const { DEFAULT_SKILLS, seedSkills } = require('../scripts/seedSkills');
    const app = require('../src/app');
    assert.equal(app.get('trust proxy'), 1);

    server = await new Promise(resolve => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const base = `${origin}/api`;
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

    const password = 'admin-password-123';
    await connection.execute('INSERT INTO users (email,password,role) VALUES (?,?,?)', [
      'admin@example.invalid',
      await bcrypt.hash(password, 10),
      'admin',
    ]);
    await connection.execute('INSERT INTO users (email,password,role) VALUES (?,?,?)', [
      'nonadmin@example.invalid',
      await bcrypt.hash(password, 10),
      'industri',
    ]);

    const adminToken = (await call('/auth/login', 'POST', { email: 'admin@example.invalid', password })).data.token;
    const otherToken = (await call('/auth/login', 'POST', { email: 'nonadmin@example.invalid', password })).data.token;

    await t.test('seedSkills populates default vocational skills idempotently without creating dummy users', async () => {
      const first = await seedSkills(pool);
      assert.equal(first.total, DEFAULT_SKILLS.length);
      const second = await seedSkills(pool);
      assert.equal(second.total, DEFAULT_SKILLS.length);
      const [[users]] = await connection.query('SELECT COUNT(*) AS total FROM users');
      assert.equal(Number(users.total), 2);
    });

    await t.test('admin can list, create, and update skills while non-admin is blocked', async () => {
      assert.equal((await call('/admin/skills', 'GET', null, otherToken)).status, 403);
      assert.equal((await call('/admin/skills', 'POST', { namaSkill: 'Coba', kategori: 'Umum' }, otherToken)).status, 403);

      const list = await call('/admin/skills', 'GET', null, adminToken);
      assert.equal(list.status, 200);
      assert.equal(list.data.length, DEFAULT_SKILLS.length);

      const createdSkill = await call('/admin/skills', 'POST', { namaSkill: 'Akuntansi Dasar UMKM', kategori: 'Akuntansi' }, adminToken);
      assert.equal(createdSkill.status, 201);
      assert.equal(createdSkill.data.nama_skill, 'Akuntansi Dasar UMKM');

      const dup = await call('/admin/skills', 'POST', { namaSkill: 'Akuntansi Dasar UMKM', kategori: 'Keuangan' }, adminToken);
      assert.equal(dup.status, 409);

      const updated = await call(`/admin/skills/${createdSkill.data.id}`, 'PATCH', { namaSkill: 'Akuntansi Komputer MYOB', kategori: 'Akuntansi' }, adminToken);
      assert.equal(updated.status, 200);
      assert.equal(updated.data.nama_skill, 'Akuntansi Komputer MYOB');

      const missing = await call('/admin/skills/999999', 'PATCH', { namaSkill: 'Tidak Ada', kategori: 'Umum' }, adminToken);
      assert.equal(missing.status, 404);
    });

    await t.test('health endpoint hides database name and legacy /uploads is not mounted', async () => {
      const health = await call('/health');
      assert.equal(health.status, 200);
      assert.equal(health.data.database, 'connected');
      assert.equal(Object.hasOwn(health.data, 'databaseDetails'), false);
      assert.equal(Object.hasOwn(health.data, 'environment'), false);
      assert.equal(JSON.stringify(health).includes(database), false);

      const legacyUploads = await fetch(`${origin}/uploads/.gitkeep`);
      assert.equal(legacyUploads.status, 404);
    });
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool) await pool.end();
    if (created) await connection.query(`DROP DATABASE \`${database}\``);
    await connection.end();
  }
});
