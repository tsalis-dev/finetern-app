const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });
const { getDbConfig } = require('../src/config/db');
const { seedSkills } = require('./seedSkills');

const REQUIRED_MIGRATIONS = [
  '001_identity_verification',
  '002_portfolio_evidence',
  '003_recruitment_matching',
  '004_adaptive_learning',
  '005_student_profile',
  '006_activity_reads',
  '007_account_settings',
  '008_vacancy_bookmarks',
];

async function bootstrapCloudDb(env = process.env) {
  const dbConfig = getDbConfig(env);
  const connection = await mysql.createConnection({
    ...dbConfig,
    multipleStatements: true,
  });

  try {
    const [tables] = await connection.execute(
      'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?',
      [dbConfig.database],
    );

    let schemaInitialized = false;
    if (tables.length === 0) {
      const schemaPath = path.join(__dirname, '../../database/schema.sql');
      const rawSchema = fs.readFileSync(schemaPath, 'utf8')
        .replace(/^CREATE DATABASE IF NOT EXISTS finetern_db[^;]*;\s*/m, '')
        .replace(/^USE finetern_db;\s*/m, '');
      await connection.query(rawSchema);
      schemaInitialized = true;
      console.log(`✅ [Bootstrap] Skema v9 (22 tabel + migrasi) berhasil dibuat pada database kosong '${dbConfig.database}'.`);
    } else {
      const [[migration]] = await connection.query(
        `SELECT COUNT(*) AS total FROM schema_migrations WHERE version IN (${REQUIRED_MIGRATIONS.map(() => '?').join(',')}) AND status = 'applied'`,
        REQUIRED_MIGRATIONS,
      );
      if (migration.total !== REQUIRED_MIGRATIONS.length) {
        throw new Error('Database sudah memiliki tabel, tetapi migrasi v9 belum lengkap. Jalankan npm run db:migrate.');
      }
      console.log(`ℹ️  [Bootstrap] Database '${dbConfig.database}' sudah memakai skema v9.`);
    }

    const skillsResult = await seedSkills(connection);
    console.log(`✅ [Bootstrap] Kamus keterampilan siap (${skillsResult.total} keterampilan aktif di database).`);

    let adminCreated = false;
    const initEmail = (env.ADMIN_INIT_EMAIL || '').trim().toLowerCase();
    const initPassword = env.ADMIN_INIT_PASSWORD || '';
    if (initEmail && initPassword) {
      if (initPassword.length < 8) {
        throw new Error('ADMIN_INIT_PASSWORD minimal 8 karakter.');
      }
      const [[admins]] = await connection.query("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
      if (Number(admins.total) === 0) {
        const hash = await bcrypt.hash(initPassword, 10);
        await connection.execute(
          "INSERT INTO users (email, password, role, is_active, session_version) VALUES (?, ?, 'admin', 1, 0)",
          [initEmail, hash],
        );
        adminCreated = true;
        console.log(`✅ [Bootstrap] Akun admin awal (${initEmail}) berhasil dibuat.`);
      } else {
        console.log('ℹ️  [Bootstrap] Akun admin sudah ada; melewati ADMIN_INIT_*.');
      }
    }

    return { schemaInitialized, skillsTotal: skillsResult.total, adminCreated };
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  bootstrapCloudDb()
    .catch(error => {
      console.error('❌ [Bootstrap] Gagal menginisialisasi database:', error.message);
      process.exitCode = 1;
    });
}

module.exports = { bootstrapCloudDb };
