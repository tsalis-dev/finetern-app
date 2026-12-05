const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { pool } = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');
const { changePassword } = require('../services/authService');
const { problem } = require('../utils/validation');
const { objectBody } = require('./authRoutes');

const router = express.Router();
const passwordAttempts = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 8, keyGenerator: req => String(req.user.id),
  skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak percobaan. Coba lagi setelah beberapa saat.', data: {} },
});

router.use(verifyToken, authorizeRoles('siswa', 'sekolah', 'industri'));
router.get('/', (req, res) => {
  res.json({ success: true, message: 'Pengaturan akun.', data: { activityBadgeEnabled: req.user.activityBadgeEnabled } });
});
router.patch('/', objectBody, async (req, res) => {
  const { activityBadgeEnabled } = req.body;
  if (typeof activityBadgeEnabled !== 'boolean') throw problem(400, 'Pilihan tanda aktivitas harus aktif atau nonaktif.');
  await pool.execute('UPDATE users SET activity_badge_enabled=? WHERE id=?', [activityBadgeEnabled, req.user.id]);
  res.json({ success: true, message: 'Pengaturan tersimpan.', data: { activityBadgeEnabled } });
});
router.patch('/password', passwordAttempts, objectBody, async (req, res) => {
  await changePassword(req.user, req.body);
  res.json({ success: true, message: 'Kata sandi diperbarui. Silakan masuk kembali.', data: {} });
});

module.exports = router;
