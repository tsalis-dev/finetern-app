const { pool } = require('../config/db');
const { getIdentity } = require('./identityService');
const v = require('../utils/validation');

async function updateAccount(user, body) {
  if (!user?.is_active || !user.canUseApp || !['sekolah', 'industri'].includes(user.role)) {
    throw v.problem(403, 'Edit profil akun hanya tersedia bagi guru atau industri terverifikasi.');
  }
  return v.transaction(pool, async db => {
    const current = await getIdentity(user.id, db);
    if (!current?.is_active || !current.canUseApp) throw v.problem(403, 'Akses profil tidak tersedia.');

    if (current.role === 'industri') {
      const allowed = ['sektor', 'kota', 'deskripsiPerusahaan'];
      if (Object.keys(body).some(key => !allowed.includes(key))) {
        throw v.problem(400, 'Hanya sektor, kota, dan deskripsi perusahaan yang dapat diubah.');
      }
      const sektor = v.text(body.sektor, 'Sektor industri', 100);
      const kota = v.text(body.kota, 'Kota', 100);
      const deskripsi = v.text(body.deskripsiPerusahaan, 'Deskripsi perusahaan', 2000, false);
      await db.execute('SELECT id FROM industries WHERE user_id=? FOR UPDATE', [user.id]);
      await db.execute(
        'UPDATE industries SET sektor_industri=?, kota_domisili=?, deskripsi_perusahaan=? WHERE user_id=?',
        [sektor, kota, deskripsi, user.id],
      );
      return getIdentity(user.id, db);
    }

    const isCoordinator = current.posisi === 'koordinator';
    const allowed = isCoordinator ? ['nama', 'akreditasi', 'alamat'] : ['nama'];
    if (Object.keys(body).some(key => !allowed.includes(key))) {
      throw v.problem(403, isCoordinator
        ? 'Hanya nama guru, akreditasi, dan alamat sekolah yang dapat diubah.'
        : 'Hanya koordinator sekolah yang dapat memperbarui data institusi sekolah.');
    }
    const nama = v.text(body.nama, 'Nama lengkap', 150);
    await db.execute('SELECT id FROM teachers WHERE user_id=? FOR UPDATE', [user.id]);
    await db.execute('UPDATE teachers SET nama_lengkap=? WHERE user_id=?', [nama, user.id]);
    if (isCoordinator && (Object.hasOwn(body, 'akreditasi') || Object.hasOwn(body, 'alamat'))) {
      const akreditasi = Object.hasOwn(body, 'akreditasi')
        ? v.text(body.akreditasi, 'Akreditasi', 10, false)
        : current.profile.akreditasi;
      const alamat = Object.hasOwn(body, 'alamat')
        ? v.text(body.alamat, 'Alamat sekolah', 1000)
        : current.profile.alamat;
      await db.execute('SELECT id FROM schools WHERE id=? FOR UPDATE', [current.profile.sekolah_id]);
      await db.execute('UPDATE schools SET akreditasi=?, alamat=? WHERE id=?', [akreditasi, alamat, current.profile.sekolah_id]);
    }
    return getIdentity(user.id, db);
  });
}

async function schoolSummary(user) {
  if (!user?.is_active || !user.canUseApp || user.role !== 'sekolah') {
    throw v.problem(403, 'Ringkasan sekolah hanya tersedia bagi guru terverifikasi.');
  }
  const schoolId = user.profile.sekolah_id;
  const [[portfolios]] = await pool.execute(`SELECT COUNT(*) AS pending
    FROM portfolios p
    JOIN students s ON s.id=p.siswa_id
    JOIN users u ON u.id=s.user_id
    JOIN verification_requests vr ON vr.siswa_id=s.id
    WHERE s.sekolah_id=? AND u.is_active=1 AND vr.status='approved'
      AND p.status_verifikasi='pending' AND p.revision_number>0`, [schoolId]);

  const verifyWhere = user.posisi === 'koordinator'
    ? "(st.sekolah_id=? OR (m.sekolah_id=? AND m.posisi='guru'))"
    : 'st.sekolah_id=?';
  const verifyParams = user.posisi === 'koordinator'
    ? [user.id, schoolId, schoolId]
    : [user.id, schoolId];
  const [[verifications]] = await pool.execute(`SELECT COUNT(*) AS pending
    FROM verification_requests r
    LEFT JOIN students st ON st.id=r.siswa_id
    LEFT JOIN school_memberships m ON m.id=r.membership_id
    WHERE r.status='pending' AND r.applicant_user_id<>? AND ${verifyWhere}`, verifyParams);

  const [[applications]] = await pool.execute(`SELECT COUNT(*) AS total,
    COALESCE(SUM(a.status_lamaran='accepted'),0) AS accepted
    FROM applications a
    JOIN students s ON s.id=a.siswa_id
    JOIN users su ON su.id=s.user_id
    JOIN verification_requests sr ON sr.siswa_id=s.id
    WHERE s.sekolah_id=? AND su.is_active=1 AND sr.status='approved'`, [schoolId]);

  return {
    pending_portfolios: Number(portfolios.pending),
    pending_verifications: Number(verifications.pending),
    applications_total: Number(applications.total),
    applications_accepted: Number(applications.accepted),
  };
}

module.exports = { updateAccount, schoolSummary };
