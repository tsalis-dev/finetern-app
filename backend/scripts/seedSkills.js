const { pool } = require('../src/config/db');

// Kamus keterampilan mikro awal yang aman dijalankan di produksi (tanpa membuat akun/data contoh).
const DEFAULT_SKILLS = [
  // RPL / Rekayasa Perangkat Lunak
  ['React Native UI Slicing', 'Frontend Mobile'],
  ['State Management Zustand', 'Frontend Mobile'],
  ['RESTful API Integration', 'Frontend Mobile'],
  ['UI/UX Slicing Figma', 'Design System'],
  ['Express.js Architecture', 'Backend Development'],
  ['MySQL Database Design', 'Database'],
  ['JWT Authentication', 'Backend Security'],
  ['Git Workflow & Collaboration', 'Developer Tools'],
  ['Mobile Animation Reanimated', 'Frontend Mobile'],
  ['Google Gemini AI Prompting', 'AI Engineering'],
  // TKJ / Teknik Komputer & Jaringan
  ['Konfigurasi Jaringan MikroTik', 'Jaringan Komputer'],
  ['Administrasi Server Linux', 'Infrastruktur & Server'],
  ['Troubleshooting Perangkat Keras', 'Teknisi Komputer'],
  // DKV / Desain Komunikasi Visual & Multimedia
  ['Desain Grafis Vektor', 'Desain Visual'],
  ['Editing Video & Motion Graphics', 'Multimedia'],
  ['Fotografi Produk & Pencahayaan', 'Multimedia'],
];

async function seedSkills(db = pool, skills = DEFAULT_SKILLS) {
  let affected = 0;
  for (const [namaSkill, kategori] of skills) {
    const [result] = await db.execute(
      'INSERT INTO skills (nama_skill, kategori) VALUES (?, ?) ON DUPLICATE KEY UPDATE kategori = VALUES(kategori)',
      [namaSkill, kategori],
    );
    affected += result.affectedRows;
  }
  const [[count]] = await db.query('SELECT COUNT(*) AS total FROM skills');
  return { seeded: skills.length, total: Number(count.total), affected };
}

if (require.main === module) {
  seedSkills()
    .then(result => console.log(`Kamus keterampilan siap (${result.seeded} keterampilan dasar dipastikan, total ${result.total} di database).`))
    .catch(error => {
      console.error('Gagal mengisi kamus keterampilan:', error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { DEFAULT_SKILLS, seedSkills };
