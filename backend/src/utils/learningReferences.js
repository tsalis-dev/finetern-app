const source = (title, publisher, url, focus) => ({ title, publisher, url, focus });

const catalog = [
  {
    skill: /\b(?:restful api|rest api|api integration|integrasi api|http|fetch api)\b/i,
    references: [
      source('Mengambil data dengan Fetch', 'MDN', 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch', 'Mulai dari permintaan GET dan cara membaca JSON. Bandingkan respons sukses dan gagal.'),
      source('Kode status HTTP', 'MDN', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status', 'Gunakan contoh 2xx dan 4xx untuk menentukan respons yang perlu ditampilkan aplikasi.'),
    ],
  },
  {
    skill: /\breanimated\b/i,
    references: [
      source('Animasi pertama', 'React Native Reanimated', 'https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/your-first-animation/', 'Coba hubungkan shared value ke gaya komponen dan ubah nilainya lewat interaksi.'),
      source('Mengatur durasi animasi', 'React Native Reanimated', 'https://docs.swmansion.com/react-native-reanimated/docs/animations/withTiming/', 'Bandingkan perubahan nilai dengan durasi dan easing yang berbeda.'),
    ],
  },
  {
    skill: /\bzustand\b/i,
    references: [
      source('Membuat dan memakai store', 'Zustand', 'https://github.com/pmndrs/zustand#first-create-a-store', 'Buat state dan aksi sederhana, lalu ambil hanya nilai yang dibutuhkan komponen.'),
    ],
  },
  {
    skill: /\b(?:figma|ui design|desain ui)\b/i,
    references: [
      source('Tata letak dengan Auto Layout', 'Figma Learn', 'https://help.figma.com/hc/en-us/articles/360040451373-Guide-to-auto-layout-in-Figma', 'Perhatikan aturan jarak, padding, dan ukuran ketika isi komponen berubah.'),
      source('Membaca ukuran dan properti desain', 'Figma Learn', 'https://help.figma.com/hc/en-us/articles/22012921621015-Guide-to-inspecting', 'Ambil ukuran, jarak, dan properti dari desain sebelum menerapkannya ke layar.'),
    ],
  },
  {
    skill: /\breact native\b/i,
    references: [
      source('Layout Flexbox', 'React Native', 'https://reactnative.dev/docs/flexbox', 'Coba atur arah konten, perataan, dan jarak agar tampilan pas di beberapa lebar layar.'),
      source('Styling komponen', 'React Native', 'https://reactnative.dev/docs/style', 'Pindahkan warna, ukuran, dan jarak ke StyleSheet yang dipakai ulang.'),
    ],
  },
  {
    skill: /\bexpress(?:\.js)?\b/i,
    references: [
      source('Routing Express', 'Express', 'https://expressjs.com/en/guide/routing/', 'Pisahkan rute berdasarkan metode HTTP dan baca parameter dari request.'),
      source('Penanganan error', 'Express', 'https://expressjs.com/en/guide/error-handling/', 'Teruskan kegagalan ke middleware error dengan kode status yang sesuai.'),
    ],
  },
  {
    skill: /\bmysql\b/i,
    references: [
      source('Relasi dengan foreign key', 'MySQL', 'https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html', 'Gunakan relasi antartabel untuk mencegah data yatim.'),
      source('Indeks untuk pencarian', 'MySQL', 'https://dev.mysql.com/doc/refman/8.4/en/optimization-indexes.html', 'Pilih indeks berdasarkan kolom yang dipakai oleh kueri.'),
    ],
  },
  {
    skill: /\b(?:jwt|json web token)\b/i,
    references: [
      source('Memvalidasi JWT', 'Auth0 Docs', 'https://auth0.com/docs/secure/tokens/json-web-tokens/validate-json-web-tokens', 'Periksa tanda tangan, issuer, audience, dan masa berlaku sebelum memakai token.'),
    ],
  },
  {
    skill: /\b(?:git|github)\b/i,
    references: [
      source('Branch dan merge dasar', 'Pro Git', 'https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging', 'Latih membuat branch, menerapkan perubahan, dan memahami hasil merge.'),
      source('Panduan pull request', 'GitHub Docs', 'https://docs.github.com/en/pull-requests/reference/pull-requests', 'Pelajari cara meminta tinjauan sebelum perubahan digabung.'),
    ],
  },
  {
    skill: /\b(?:gemini|prompting|prompt engineering)\b/i,
    references: [
      source('Strategi menyusun prompt', 'Google AI Studio', 'https://aistudio.google.com/docs/prompting-strategies', 'Tulis instruksi, konteks, dan contoh keluaran yang spesifik.'),
      source('Keluaran terstruktur', 'Google AI Studio', 'https://aistudio.google.com/docs/structured-output', 'Gunakan skema JSON dan uji kecocokan keluaran sebelum dipakai aplikasi.'),
    ],
  },
];

function learningReferences(skillName) {
  return catalog.find(topic => topic.skill.test(skillName || ''))?.references || [];
}

module.exports = { learningReferences };
