const express = require('express');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');
const activity = require('../services/activityService');

const router = express.Router();
router.use(verifyToken, authorizeRoles('siswa', 'sekolah', 'industri'));
router.get('/', async (req, res) => {
  res.json({ success: true, message: 'Daftar aktivitas.', data: await activity.list(req.user, req.query.cursor) });
});
router.get('/unread', async (req, res) => {
  res.json({ success: true, message: 'Status aktivitas.', data: await activity.unread(req.user) });
});
router.post('/read-all', async (req, res) => {
  res.json({ success: true, message: 'Semua aktivitas ditandai sudah dibaca.', data: await activity.markAllRead(req.user) });
});
router.patch('/:source/:id/read', async (req, res) => {
  await activity.markRead(req.user, req.params.source, req.params.id);
  res.json({ success: true, message: 'Aktivitas ditandai sudah dibaca.', data: {} });
});

module.exports = router;
