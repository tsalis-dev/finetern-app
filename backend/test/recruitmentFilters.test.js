const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

test('Wave 4: student vacancy filtering/sorting and industry applicant match_rate sorting', async () => {
  const database = `finetern_w4_test_${randomBytes(6).toString('hex')}`;
  const evidenceDir = await fs.mkdtemp(path.join(os.tmpdir(), 'finetern-w4-ver-'));
  const portfolioDir = await fs.mkdtemp(path.join(os.tmpdir(), 'finetern-w4-port-'));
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
    const [s1] = await connection.execute("INSERT INTO skills (nama_skill, kategori) VALUES ('UI Slicing', 'Mobile')");
    const [s2] = await connection.execute("INSERT INTO skills (nama_skill, kategori) VALUES ('API Integration', 'Backend')");
    const skill1 = s1.insertId, skill2 = s2.insertId;

    const admin = (await call('/auth/login', 'POST', { email: 'admin@example.invalid', password })).data;
    const coord = (await call('/auth/register', 'POST', {
      role: 'sekolah', newSchool: true, email: 'coord@example.invalid', password, passwordConfirmation: password,
      nama: 'Koordinator', schoolName: 'SMK Filter', npsn: '87654321', alamat: 'Jl. Filter', contactPhone: '0812',
    })).data;
    const schoolReq = coord.user.verification.find(r => r.sekolah_id).id;
    await uploadEvidence(schoolReq, coord.token);
    await call(`/verification/${schoolReq}/review`, 'POST', { status: 'approved', note: 'OK' }, admin.token);

    const makeStudent = async (email, nama, score1, score2) => {
      const st = (await call('/auth/register', 'POST', {
        role: 'siswa', schoolId: coord.user.profile.sekolah_id, email, password, passwordConfirmation: password,
        nama, jurusan: 'RPL', kelas: 'XII',
      })).data;
      await call(`/verification/${st.user.verification[0].id}/review`, 'POST', { status: 'approved', note: 'OK' }, coord.token);
      if (score1) {
        const f = new FormData();
        f.append('title', 'Work 1'); f.append('deskripsi', 'Desc'); f.append('skillId', String(skill1)); f.append('projectUrl', 'https://example.com/1');
        const p = await (await fetch(`${base}/portfolios`, { method: 'POST', headers: { Authorization: `Bearer ${st.token}` }, body: f })).json();
        await call(`/portfolios/${p.data.id}/review`, 'POST', { status: 'approved', note: 'OK', version: 1, proficiency: score1 }, coord.token);
      }
      if (score2) {
        const f = new FormData();
        f.append('title', 'Work 2'); f.append('deskripsi', 'Desc'); f.append('skillId', String(skill2)); f.append('projectUrl', 'https://example.com/2');
        const p = await (await fetch(`${base}/portfolios`, { method: 'POST', headers: { Authorization: `Bearer ${st.token}` }, body: f })).json();
        await call(`/portfolios/${p.data.id}/review`, 'POST', { status: 'approved', note: 'OK', version: 1, proficiency: score2 }, coord.token);
      }
      return st;
    };

    const studentA = await makeStudent('a@example.invalid', 'Siswa A', 80, 40);
    const studentB = await makeStudent('b@example.invalid', 'Siswa B', 100, 100);

    const industry = (await call('/auth/register', 'POST', {
      role: 'industri', email: 'hr@example.invalid', password, passwordConfirmation: password,
      nama: 'HRD', companyName: 'PT Filter', sektor: 'IT', kota: 'Bandung', nomorRegistrasi: 'NIB-W4', contactPhone: '0812',
    })).data;
    const indReq = industry.user.verification.find(r => r.industri_id).id;
    await uploadEvidence(indReq, industry.token);
    await call(`/verification/${indReq}/review`, 'POST', { status: 'approved', note: 'OK' }, admin.token);

    const dSoon = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const dMid = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
    const dLate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

    // Vacancy 1: onsite, deadline mid, requires skill1 (80) wajib + skill2 (80) nilai_tambah -> StudentA gets ~83.33% eligible!
    const v1 = (await call('/vacancies', 'POST', {
      title: 'Onsite Mid', deskripsi: 'Desc', location: 'Bandung', workMode: 'onsite', quota: 3, deadline: dMid,
      requirements: [{ skillId: skill1, importance: 'wajib', weight: 20, minProficiency: 80 }, { skillId: skill2, importance: 'nilai_tambah', weight: 10, minProficiency: 80 }],
    }, industry.token)).data;

    // Vacancy 2: remote, deadline late, requires skill1 (70) wajib only -> StudentA gets 100% eligible!
    const v2 = (await call('/vacancies', 'POST', {
      title: 'Remote Best Match', deskripsi: 'Desc', location: 'Jakarta', workMode: 'remote', quota: 3, deadline: dLate,
      requirements: [{ skillId: skill1, importance: 'wajib', weight: 10, minProficiency: 70 }],
    }, industry.token)).data;

    // Vacancy 3: hybrid, deadline soon, requires skill2 (90) wajib -> StudentA gets 44.44% NOT eligible!
    const v3 = (await call('/vacancies', 'POST', {
      title: 'Hybrid Soon Ineligible', deskripsi: 'Desc', location: 'Surabaya', workMode: 'hybrid', quota: 3, deadline: dSoon,
      requirements: [{ skillId: skill2, importance: 'wajib', weight: 10, minProficiency: 90 }],
    }, industry.token)).data;

    // Filter by workMode
    const remoteOnly = await call('/vacancies?workMode=remote', 'GET', null, studentA.token);
    assert.deepEqual(remoteOnly.data.items.map(i => i.id), [v2.id]);
    assert.equal((await call('/vacancies?workMode=invalid', 'GET', null, studentA.token)).status, 400);

    // Filter eligibleOnly
    const eligible = await call('/vacancies?eligibleOnly=true&sort=match', 'GET', null, studentA.token);
    assert.deepEqual(eligible.data.items.map(i => i.id), [v2.id, v1.id]);

    // Sort by deadline
    const byDeadline = await call('/vacancies?sort=deadline', 'GET', null, studentA.token);
    assert.deepEqual(byDeadline.data.items.map(i => i.id), [v3.id, v1.id, v2.id]);

    // Sort by match descending
    const byMatch = await call('/vacancies?sort=match', 'GET', null, studentA.token);
    assert.deepEqual(byMatch.data.items.map(i => i.id), [v2.id, v1.id, v3.id]);

    // Industry applicant sorting by match_rate DESC vs latest
    // StudentB (100%) applies FIRST to v1, then StudentA (83.33%) applies SECOND to v1
    const appB = (await call(`/vacancies/${v1.id}/apply`, 'POST', { version: 1, shareConsent: true }, studentB.token)).data;
    const appA = (await call(`/vacancies/${v1.id}/apply`, 'POST', { version: 1, shareConsent: true }, studentA.token)).data;

    const latestOrder = await call('/applications/industry?sort=latest', 'GET', null, industry.token);
    assert.deepEqual(latestOrder.data.items.map(i => i.id), [appA.id, appB.id]);

    const matchOrder = await call('/applications/industry?sort=match', 'GET', null, industry.token);
    assert.deepEqual(matchOrder.data.items.map(i => i.id), [appB.id, appA.id]);
    assert.equal((await call('/applications/industry?sort=bogus', 'GET', null, industry.token)).status, 400);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool) await pool.end();
    if (created) await connection.query(`DROP DATABASE \`${database}\``);
    await connection.end();
    await fs.rm(evidenceDir, { recursive: true, force: true });
    await fs.rm(portfolioDir, { recursive: true, force: true });
  }
});
