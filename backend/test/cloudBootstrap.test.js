const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const mysql = require('mysql2/promise');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

const { getDbConfig } = require('../src/config/db');
const { bootstrapCloudDb } = require('../scripts/bootstrapCloudDb');

test('getDbConfig supports DATABASE_URL, Railway MYSQL* vars, and SSL toggles', () => {
  const fromUrl = getDbConfig({
    DATABASE_URL: 'mysql://avnadmin:s3cr%40t@mysql-demo.aivencloud.com:21456/defaultdb?ssl-mode=REQUIRED',
  });
  assert.equal(fromUrl.host, 'mysql-demo.aivencloud.com');
  assert.equal(fromUrl.port, 21456);
  assert.equal(fromUrl.user, 'avnadmin');
  assert.equal(fromUrl.password, 's3cr@t');
  assert.equal(fromUrl.database, 'defaultdb');
  assert.deepEqual(fromUrl.ssl, { rejectUnauthorized: true });

  const fromRailway = getDbConfig({
    MYSQLHOST: 'mysql.railway.internal',
    MYSQLPORT: '3306',
    MYSQLUSER: 'root',
    MYSQLPASSWORD: 'pw',
    MYSQLDATABASE: 'railway',
    DB_SSL: 'false',
  });
  assert.equal(fromRailway.host, 'mysql.railway.internal');
  assert.equal(fromRailway.database, 'railway');
  assert.equal(fromRailway.ssl, undefined);

  const explicitOverridesUrl = getDbConfig({
    DATABASE_URL: 'mysql://wrong:wrong@wrong:3306/wrong',
    DB_HOST: '127.0.0.1',
    DB_USER: 'root',
    DB_PASS: '',
    DB_NAME: 'local_db',
  });
  assert.equal(explicitOverridesUrl.host, '127.0.0.1');
  assert.equal(explicitOverridesUrl.database, 'local_db');
});

test('bootstrapCloudDb initializes empty database idempotently with schema v9, default skills, and optional initial admin', async () => {
  const database = `finetern_boot_test_${randomBytes(5).toString('hex')}`;
  const host = process.env.TEST_DB_HOST || process.env.DB_HOST || 'localhost';
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(host));
  const port = Number(process.env.TEST_DB_PORT || process.env.DB_PORT) || 3306;
  const user = process.env.TEST_DB_USER || process.env.DB_USER || 'root';
  const password = process.env.TEST_DB_PASS ?? process.env.DB_PASS ?? '';

  const conn = await mysql.createConnection({ host, port, user, password });
  let created = false;
  try {
    await conn.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    created = true;

    const env = {
      DB_HOST: host,
      DB_PORT: String(port),
      DB_USER: user,
      DB_PASS: password,
      DB_NAME: database,
      ADMIN_INIT_EMAIL: 'admin.cloud@finetern.test',
      ADMIN_INIT_PASSWORD: 'StrongPassword123!',
    };

    const first = await bootstrapCloudDb(env);
    assert.equal(first.schemaInitialized, true);
    assert.ok(first.skillsTotal >= 16);
    assert.equal(first.adminCreated, true);

    // Second run must be completely idempotent and never recreate schema or duplicate admin
    const second = await bootstrapCloudDb(env);
    assert.equal(second.schemaInitialized, false);
    assert.equal(second.skillsTotal, first.skillsTotal);
    assert.equal(second.adminCreated, false);
  } finally {
    if (created) await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await conn.end();
  }
});
