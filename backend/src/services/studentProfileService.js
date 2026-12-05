const { randomUUID } = require('node:crypto');
const { pool } = require('../config/db');
const { getIdentity } = require('./identityService');
const { extension } = require('../utils/evidenceFiles');
const { problem, transaction } = require('../utils/validation');

function requireStudent(user) {
  if (user.role !== 'siswa' || !user.canUseApp) {
    throw problem(403, 'Profil pribadi hanya tersedia bagi siswa dengan akses aktif.');
  }
}

async function update(user, fields, file) {
  const hasBio = Object.hasOwn(fields, 'biodata');
  const remove = fields.removePhoto === 'true';
  if (Object.keys(fields).some(key => !['biodata', 'removePhoto'].includes(key)) ||
      (Object.hasOwn(fields, 'removePhoto') && !remove) || (remove && file) ||
      (!hasBio && !file && !remove)) {
    throw problem(400, 'Hanya biodata dan foto profil yang dapat diubah.');
  }
  if (hasBio && (typeof fields.biodata !== 'string' || fields.biodata.trim().length > 500)) {
    throw problem(400, 'Biodata maksimal 500 karakter.');
  }
  if (file && !['jpg', 'png'].includes(extension(file.buffer))) {
    throw problem(400, 'Gunakan foto dengan format JPG atau PNG.');
  }
  return transaction(pool, async db => {
    const [[student]] = await db.execute('SELECT id FROM students WHERE user_id=? FOR UPDATE', [user.id]);
    const current = await getIdentity(user.id, db);
    if (!student || !current?.is_active) throw problem(403, 'Akses profil tidak tersedia.');
    requireStudent(current);
    if (hasBio) {
      await db.execute('UPDATE students SET biodata=? WHERE id=?', [fields.biodata.trim() || null, student.id]);
    }
    if (file) {
      await db.execute('INSERT INTO student_profile_photos(id,photo_data) VALUES(?,?) ON DUPLICATE KEY UPDATE photo_data=?',
        [student.id, file.buffer, file.buffer]);
    } else if (remove) {
      await db.execute('DELETE FROM student_profile_photos WHERE id=?', [student.id]);
    }
    if (file || remove) {
      await db.execute('UPDATE students SET photo_revision=? WHERE id=?', [file ? randomUUID() : null, student.id]);
    }
    return getIdentity(user.id, db);
  });
}

async function photo(user, revision) {
  requireStudent(user);
  const [[row]] = await pool.execute(`SELECT p.photo_data FROM student_profile_photos p
    JOIN students s ON s.id=p.id WHERE s.user_id=? AND s.photo_revision=?`, [user.id, revision]);
  if (!row) throw problem(404, 'Foto profil tidak ditemukan.');
  return { buffer: row.photo_data, extension: extension(row.photo_data) };
}

module.exports = { requireStudent, update, photo };
