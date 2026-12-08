const express = require('express');
const multer = require('multer');
const { verifyToken } = require('../middlewares/authMiddleware');
const { profile } = require('../controllers/authController');
const service = require('../services/studentProfileService');
const accountService = require('../services/accountProfileService');
const { objectBody } = require('./authRoutes');
const { problem } = require('../utils/validation');

const router = express.Router();
const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 2, fieldSize: 2048 },
}).single('photo');

function readProfileForm(req, res, next) {
  if (!req.is('multipart/form-data')) throw problem(400, 'Format pengiriman profil tidak valid.');
  photoUpload(req, res, error => {
    if (error) return next(problem(400, 'Kirim satu foto JPG atau PNG dengan ukuran maksimal 2 MB.'));
    next();
  });
}

router.use(verifyToken);
router.get('/me', profile);
router.patch('/me', (req, res, next) => {
  service.requireStudent(req.user);
  next();
}, readProfileForm, async (req, res) => {
  const data = await service.update(req.user, req.body, req.file);
  res.json({ success: true, message: 'Perubahan profil tersimpan.', data });
});
router.get('/me/photo/:revision', async (req, res) => {
  const photo = await service.photo(req.user, req.params.revision);
  const mime = photo.extension === 'png' ? 'image/png' : 'image/jpeg';
  const data = 'data:' + mime + ';base64,' + photo.buffer.toString('base64');
  res.json({ success: true, message: 'Foto profil.', data });
});
router.patch('/account', objectBody, async (req, res) => {
  const data = await accountService.updateAccount(req.user, req.body);
  res.json({ success: true, message: 'Perubahan profil tersimpan.', data });
});
router.get('/school-summary', async (req, res) => {
  const data = await accountService.schoolSummary(req.user);
  res.json({ success: true, message: 'Ringkasan sekolah.', data });
});

module.exports = router;
