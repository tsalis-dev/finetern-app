const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

const PNG_1X1 = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082', 'hex');

test('Wave 3: candidate biodata/photo consent access, non-student profile editing, and school dashboard metrics', async t => {
  const database = `finetern_w3_test_${randomBytes(6).toString('hex')}`;
  const evidenceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'finetern-w3-ver-'));
  const portfolioDir = await fs.mkdtemp(path.join(os.tmpdir(), 'finetern-w3-port-'));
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
    process.env.VERIFICATION_UPLOAD_DIR = evidenceDir;
    process.env.PORTFOLIO_UPLOAD_DIR = portfolioDir;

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
    const uploadEvidence = async (reqId, token) => {
      const form = new FormData();
      form.append('file', new Blob(['%PDF-1.4\ntest\n%%EOF'], { type: 'application/pdf' }), 'bukti.pdf');
      const res = await fetch(`${base}/verification/${reqId}/evidence`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
      });
      assert.equal(res.status, 201);
    };

    const password = 'test-password-123';
    await connection.execute('INSERT INTO users (email,password,role) VALUES (?,?,?)', ['admin@example.invalid', await bcrypt.hash(password, 10), 'admin']);
    const [skillRes] = await connection.execute("INSERT INTO skills (nama_skill, kategori) VALUES ('React Native UI', 'Mobile')");
    const skillId = skillRes.insertId;

    const admin = (await call('/auth/login', 'POST', { email: 'admin@example.invalid', password })).data;
    const coord = (await call('/auth/register', 'POST', {
      role: 'sekolah', newSchool: true, email: 'coord@example.invalid', password, passwordConfirmation: password,
      nama: 'Bu Koordinator', schoolName: 'SMK Uji 1', npsn: '12345678', alamat: 'Jl. Lama No 1', contactPhone: '08123456',
    })).data;
    const schoolReq = coord.user.verification.find(r => r.sekolah_id).id;
    await uploadEvidence(schoolReq, coord.token);
    assert.equal((await call(`/verification/${schoolReq}/review`, 'POST', { status: 'approved', note: 'OK' }, admin.token)).status, 200);

    const teacher = (await call('/auth/register', 'POST', {
      role: 'sekolah', newSchool: false, schoolId: coord.user.profile.sekolah_id,
      email: 'guru@example.invalid', password, passwordConfirmation: password, nama: 'Pak Guru',
    })).data;
    assert.equal((await call(`/verification/${teacher.user.verification[0].id}/review`, 'POST', { status: 'approved', note: 'OK' }, coord.token)).status, 200);

    const student = (await call('/auth/register', 'POST', {
      role: 'siswa', schoolId: coord.user.profile.sekolah_id, email: 'siswa@example.invalid',
      password, passwordConfirmation: password, nama: 'Siswa Uji', jurusan: 'RPL', kelas: 'XII RPL 1',
    })).data;
    assert.equal((await call(`/verification/${student.user.verification[0].id}/review`, 'POST', { status: 'approved', note: 'OK' }, teacher.token)).status, 200);

    // Pending student so schoolSummary counts pending_verifications = 1
    await call('/auth/register', 'POST', {
      role: 'siswa', schoolId: coord.user.profile.sekolah_id, email: 'pending@example.invalid',
      password, passwordConfirmation: password, nama: 'Calon Siswa', jurusan: 'RPL', kelas: 'XI RPL 1',
    });

    const industry = (await call('/auth/register', 'POST', {
      role: 'industri', email: 'hr@example.invalid', password, passwordConfirmation: password,
      nama: 'HRD Uji', companyName: 'PT Studio Uji', sektor: 'IT', kota: 'Bandung', nomorRegistrasi: 'NIB-001', contactPhone: '08123456',
    })).data;
    const indReq = industry.user.verification.find(r => r.industri_id).id;
    await uploadEvidence(indReq, industry.token);
    assert.equal((await call(`/verification/${indReq}/review`, 'POST', { status: 'approved', note: 'OK' }, admin.token)).status, 200);

    await t.test('industry and school accounts can update allowed profile fields with role boundaries', async () => {
      const indUpdate = await call('/profile/account', 'PATCH', {
        sektor: 'Software Engineering',
        kota: 'Jakarta Selatan',
        deskripsiPerusahaan: 'Perusahaan teknologi fokus aplikasi mobile vokasi.',
      }, industry.token);
      assert.equal(indUpdate.status, 200);
      assert.equal(indUpdate.data.profile.deskripsi_perusahaan, 'Perusahaan teknologi fokus aplikasi mobile vokasi.');

      // Non-coordinator teacher cannot update school akreditasi/alamat
      const blocked = await call('/profile/account', 'PATCH', { nama: 'Pak Guru Baru', akreditasi: 'A' }, teacher.token);
      assert.equal(blocked.status, 403);
      const teacherOk = await call('/profile/account', 'PATCH', { nama: 'Pak Guru Senior' }, teacher.token);
      assert.equal(teacherOk.status, 200);
      assert.equal(teacherOk.data.nama, 'Pak Guru Senior');

      // Coordinator can update school akreditasi & alamat
      const coordOk = await call('/profile/account', 'PATCH', { nama: 'Bu Koordinator', akreditasi: 'A', alamat: 'Jl. Pendidikan No 99' }, coord.token);
      assert.equal(coordOk.status, 200);
      assert.equal(coordOk.data.profile.akreditasi, 'A');
      assert.equal(coordOk.data.profile.alamat, 'Jl. Pendidikan No 99');
    });

    await t.test('student biodata & photo are shared on active application, revoked on withdrawal, and school summary tracks metrics', async () => {
      // Student saves biodata and profile photo
      const profileForm = new FormData();
      profileForm.append('biodata', 'Suka membangun aplikasi React Native.');
      profileForm.append('photo', new Blob([PNG_1X1], { type: 'image/png' }), 'avatar.png');
      const savedProf = await fetch(`${base}/profile/me`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${student.token}` }, body: profileForm,
      });
      assert.equal(savedProf.status, 200);

      // Student submits 2 portfolios: 1 approved, 1 pending
      const sub1 = new FormData();
      sub1.append('title', 'Aplikasi Katalog'); sub1.append('deskripsi', 'Karya UI'); sub1.append('skillId', String(skillId)); sub1.append('projectUrl', 'https://example.com/1');
      const p1 = await (await fetch(`${base}/portfolios`, { method: 'POST', headers: { Authorization: `Bearer ${student.token}` }, body: sub1 })).json();
      assert.equal((await call(`/portfolios/${p1.data.id}/review`, 'POST', { status: 'approved', note: 'Bagus', version: 1, proficiency: 90 }, teacher.token)).status, 200);

      const sub2 = new FormData();
      sub2.append('title', 'Aplikasi Menunggu'); sub2.append('deskripsi', 'Pending'); sub2.append('skillId', String(skillId)); sub2.append('projectUrl', 'https://example.com/2');
      await fetch(`${base}/portfolios`, { method: 'POST', headers: { Authorization: `Bearer ${student.token}` }, body: sub2 });

      // Industry publishes vacancy and student sees deskripsi_perusahaan
      const future = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
      const vac = (await call('/vacancies', 'POST', {
        title: 'Mobile Intern', deskripsi: 'Belajar mobile', location: 'Bandung', workMode: 'hybrid',
        quota: 2, deadline: future, requirements: [{ skillId, importance: 'wajib', weight: 10, minProficiency: 70 }],
      }, industry.token)).data;
      const vacDetail = await call(`/vacancies/${vac.id}`, 'GET', null, student.token);
      assert.equal(vacDetail.data.deskripsi_perusahaan, 'Perusahaan teknologi fokus aplikasi mobile vokasi.');

      // Student applies
      const appRes = await call(`/vacancies/${vac.id}/apply`, 'POST', { version: vac.revision_number, shareConsent: true }, student.token);
      assert.equal(appRes.status, 201);
      const appId = appRes.data.id;

      // Industry reads applicant biodata and photo while consent active
      const detail = await call(`/applications/${appId}`, 'GET', null, industry.token);
      assert.equal(detail.data.profile.biodata, 'Suka membangun aplikasi React Native.');
      assert.equal(detail.data.profile.has_photo, true);

      const photoRes = await call(`/applications/${appId}/photo`, 'GET', null, industry.token);
      assert.equal(photoRes.status, 200);
      assert.match(photoRes.data, /^data:image\/png;base64,/);

      // School cannot access application photo endpoint
      assert.equal((await call(`/applications/${appId}/photo`, 'GET', null, teacher.token)).status, 403);

      // Industry accepts -> school summary reflects 1 pending portfolio, 1 pending verification, 1 total & 1 accepted application
      assert.equal((await call(`/applications/${appId}/review`, 'POST', { status: 'accepted', note: 'Selamat datang', version: 1 }, industry.token)).status, 200);
      const summary = await call('/profile/school-summary', 'GET', null, teacher.token);
      assert.equal(summary.status, 200);
      assert.deepEqual(summary.data, {
        pending_portfolios: 1,
        pending_verifications: 1,
        applications_total: 1,
        applications_accepted: 1,
      });

      // Student withdraws -> industry immediately loses photo & profile access
      assert.equal((await call(`/applications/${appId}/withdraw`, 'POST', { version: 2 }, student.token)).status, 200);
      assert.equal((await call(`/applications/${appId}/photo`, 'GET', null, industry.token)).status, 403);
    });
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool) await pool.end();
    if (created) await connection.query(`DROP DATABASE \`${database}\``);
    await connection.end();
    await fs.rm(evidenceDir, { recursive: true, force: true });
    await fs.rm(portfolioDir, { recursive: true, force: true });
  }
});
