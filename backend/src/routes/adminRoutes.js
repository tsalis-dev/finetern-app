const express = require('express');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');
const { objectBody } = require('./authRoutes');
const verification = require('../controllers/verificationController');
const v = require('../utils/validation');

const router = express.Router();
router.use(verifyToken, authorizeRoles('admin'));

router.patch('/accounts/:id/activity', objectBody, verification.accountActivity);

router.post('/accounts/:id/reset-password', objectBody, async (req, res) => {
  const target = v.id(req.params.id);
  v.text(req.body.note, 'Alasan reset kata sandi', 2000);
  const temporaryPassword = randomBytes(9).toString('base64url');
  const hash = await bcrypt.hash(temporaryPassword, 10);
  const [result] = await pool.execute(
    "UPDATE users SET password=?, session_version=session_version+1 WHERE id=? AND role<>'admin'",
    [hash, target],
  );
  if (!result.affectedRows) throw v.problem(404, 'Akun tidak ditemukan atau merupakan akun admin.');
  res.json({
    success: true,
    message: 'Kata sandi sementara dibuat dan seluruh sesi lama akun tersebut telah diakhiri.',
    data: { id: target, temporaryPassword },
  });
});

router.get('/skills', async (req, res) => {
  const [rows] = await pool.query(`SELECT k.id, k.nama_skill, k.kategori,
    (SELECT COUNT(*) FROM portfolios p WHERE p.skill_id = k.id) AS portfolio_count,
    (SELECT COUNT(*) FROM vacancy_skills vs WHERE vs.skill_id = k.id) AS vacancy_count
    FROM skills k ORDER BY k.kategori, k.nama_skill`);
  res.json({
    success: true,
    message: 'Kamus keterampilan.',
    data: rows.map(row => ({
      ...row,
      portfolio_count: Number(row.portfolio_count),
      vacancy_count: Number(row.vacancy_count),
    })),
  });
});

router.post('/skills', objectBody, async (req, res) => {
  const namaSkill = v.text(req.body.namaSkill, 'Nama keterampilan', 100);
  const kategori = v.text(req.body.kategori, 'Kategori keterampilan', 100);
  try {
    const [result] = await pool.execute('INSERT INTO skills (nama_skill, kategori) VALUES (?, ?)', [namaSkill, kategori]);
    res.status(201).json({
      success: true,
      message: 'Keterampilan ditambahkan ke kamus.',
      data: { id: result.insertId, nama_skill: namaSkill, kategori },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw v.problem(409, 'Nama keterampilan tersebut sudah ada di kamus.');
    throw error;
  }
});

router.patch('/skills/:id', objectBody, async (req, res) => {
  const skillId = v.id(req.params.id);
  const namaSkill = v.text(req.body.namaSkill, 'Nama keterampilan', 100);
  const kategori = v.text(req.body.kategori, 'Kategori keterampilan', 100);
  try {
    const [result] = await pool.execute('UPDATE skills SET nama_skill=?, kategori=? WHERE id=?', [namaSkill, kategori, skillId]);
    if (!result.affectedRows) throw v.problem(404, 'Keterampilan tidak ditemukan.');
    res.json({
      success: true,
      message: 'Keterampilan diperbarui.',
      data: { id: skillId, nama_skill: namaSkill, kategori },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw v.problem(409, 'Nama keterampilan tersebut sudah digunakan.');
    throw error;
  }
});

module.exports = router;
