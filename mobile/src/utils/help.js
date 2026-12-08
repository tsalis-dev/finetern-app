const accountTopics = [
  {
    id: 'verification',
    question: 'Kenapa akun saya masih menunggu verifikasi?',
    keywords: 'daftar akun pending ditolak status verifikasi persetujuan',
    answer: 'Guru sekolah memeriksa akun siswa, koordinator memeriksa akun guru, dan admin memeriksa institusi sekolah serta industri. Buka Status verifikasi untuk membaca keputusan dan catatan perbaikan.',
    signedIn: true,
    action: { label: 'Buka Status verifikasi', destination: ['VerificationStatus'] },
  },
  {
    id: 'login',
    question: 'Apa yang perlu dicek jika saya gagal masuk?',
    keywords: 'login log in masuk gagal salah email akun kata sandi password',
    answer: 'Pastikan email, kata sandi, dan pilihan peran sesuai dengan akunmu. Jika layar menunjukkan gangguan koneksi, periksa jaringan lalu coba lagi. Pengajuan yang masih diperiksa akan membuka layar Status verifikasi setelah kamu berhasil masuk.',
  },
  {
    id: 'forgot-password',
    question: 'Bagaimana jika saya lupa kata sandi?',
    keywords: 'lupa kata sandi forgot password reset pulihkan akun terkunci',
    answer: 'Hubungi pengelola Finetern atau koordinator sekolahmu melalui kontak resmi dengan menyertakan email terdaftar. Pengelola akan membuatkan kata sandi sementara dan mengakhiri sesi lama; setelah masuk, segera ubah kata sandimu di menu Pengaturan.',
  },
  {
    id: 'role',
    question: 'Peran apa yang harus dipilih saat masuk?',
    keywords: 'ganti peran salah role siswa guru sekolah perusahaan industri',
    answer: 'Pilih Siswa untuk mencari magang, Guru untuk akun pribadi guru atau koordinator sekolah, dan Industri untuk perwakilan tempat magang. Jika salah memilih, ketuk Ganti pada layar masuk.',
  },
  {
    id: 'password',
    question: 'Bagaimana cara mengganti kata sandi?',
    keywords: 'password keamanan sandi lama ubah akun keluar sesi',
    answer: 'Buka Pengaturan dan pilih Ganti kata sandi. Siapkan kata sandi saat ini, lalu masukkan kata sandi baru minimal 8 karakter. Setelah tersimpan, masuk lagi di semua perangkat dengan sandi baru.',
    signedIn: true,
    action: { label: 'Buka Ganti kata sandi', destination: ['ChangePassword'] },
  },
  {
    id: 'activity',
    question: 'Di mana saya bisa melihat pembaruan terbaru?',
    keywords: 'notifikasi lonceng aktivitas belum dibaca badge pemberitahuan',
    answer: 'Buka lonceng Aktivitas di Beranda atau di layar Status verifikasi saat akunmu masih diperiksa. Ketuk pembaruan untuk melihat rinciannya. Pengaturan Tanda belum dibaca mengontrol titik di lonceng Beranda.',
    signedIn: true,
    action: { label: 'Buka Aktivitas', destination: ['Activity'] },
  },
];

const roleTopics = {
  siswa: [
    {
      id: 'match',
      question: 'Kenapa kecocokan 91% tapi saya belum bisa melamar?',
      keywords: 'matching skor 80 91 nilai minimum keterampilan wajib syarat lamaran',
      answer: 'Kamu perlu skor kecocokan minimal 80% dan harus memenuhi nilai minimum setiap keterampilan wajib. Misalnya, skor 91% belum cukup kalau nilai API kamu 55 dan syaratnya 70. Buka rincian lowongan untuk melihat nilai yang perlu ditingkatkan serta status kuota dan tenggatnya.',
      action: { label: 'Buka Magang', returnToRoot: true, destination: ['StudentRoot', { screen: 'Eksplorasi', params: { view: 'vacancies' } }] },
    },
    {
      id: 'saved-vacancies',
      question: 'Di mana saya bisa melihat lowongan yang saya simpan?',
      keywords: 'bookmark penanda favorit daftar hapus arsip',
      answer: 'Ketuk ikon simpan pada daftar atau rincian lowongan, lalu buka Magang dan pilih Disimpan. Ketuk kembali ikon yang terisi untuk menghapus simpanan. Lowongan yang sudah ditutup atau melewati tenggat tetap bisa dilihat di sana.',
      action: { label: 'Buka lowongan disimpan', returnToRoot: true, destination: ['StudentRoot', { screen: 'Eksplorasi', params: { view: 'saved' } }] },
    },
    {
      id: 'work-revision',
      question: 'Bagaimana cara memperbaiki karya setelah mendapat catatan guru?',
      keywords: 'revisi ditolak penilaian portofolio bukti unggah pengajuan ulang',
      answer: 'Di Karya, buka pengajuan dengan status Perlu perbaikan. Baca catatan guru, ubah bagian yang diminta, lalu kirim kembali untuk diperiksa. Riwayat karya menyimpan versi sebelumnya.',
      action: { label: 'Buka Karya', returnToRoot: true, destination: ['StudentRoot', { screen: 'PortofolioTab', params: { view: 'projects', workStatus: 'revision' } }] },
    },
    {
      id: 'quiz',
      question: 'Kenapa nilai latihan belum mengubah skor kecocokan?',
      keywords: 'kuis gemini belajar nilai keterampilan mini proyek matching',
      answer: 'Nilai latihan mencatat progres belajarmu. Skor kecocokan memakai nilai keterampilan dari bukti karya yang sudah dinilai dan disetujui guru. Kamu bisa mengajukan hasil mini proyek sebagai karya.',
      action: { label: 'Buka Materi belajar', destination: ['AIMentor'] },
    },
    {
      id: 'withdraw',
      question: 'Apa yang terjadi jika saya menarik lamaran?',
      keywords: 'batal tarik hapus lamar ulang persetujuan berbagi profil bukti',
      answer: 'Status lamaran berubah menjadi Ditarik dan akses industri ke profil serta bukti melalui lamaran itu berakhir. Riwayat tetap tersedia. Setelah penarikan, kamu tidak bisa melamar lagi ke lowongan yang sama.',
      action: { label: 'Buka Lamaran saya', destination: ['MyApplications'] },
    },
  ],
  sekolah: [
    {
      id: 'review-work',
      question: 'Bagaimana cara memeriksa dan menilai karya siswa?',
      keywords: 'bukti penilaian tugas pending menyetujui revisi memberi nilai',
      answer: 'Buka antrean Bukti karya, pilih karya yang menunggu, lalu periksa buktinya sebelum masuk ke Penilaian. Setiap keputusan memerlukan catatan. Jika menyetujui, isi nilai keterampilan 1–100. Siswa menerima hasilnya di Aktivitas dan bisa membaca catatan di rincian karya.',
      action: { label: 'Buka antrean karya', returnToRoot: true, destination: ['SchoolRoot', { screen: 'Karya', params: { reviewStatus: 'pending' } }] },
    },
    {
      id: 'school-verification',
      question: 'Pengajuan akun siapa yang bisa saya periksa?',
      keywords: 'verifikasi siswa guru sekolah koordinator izin akses',
      answer: 'Guru aktif yang sudah disetujui dapat memeriksa pengajuan siswa di sekolahnya. Koordinator sekolah juga dapat memeriksa pengajuan guru di sekolah yang sama. Buka Verifikasi untuk melihat antrean sesuai kewenanganmu.',
      action: { label: 'Buka Verifikasi', returnToRoot: true, destination: ['SchoolRoot', { screen: 'Validasi', params: { reviewStatus: 'pending', kind: '' } }] },
    },
    {
      id: 'school-applications',
      question: 'Di mana saya bisa memantau hasil seleksi siswa?',
      keywords: 'lamaran industri status diterima ditolak magang pelamar',
      answer: 'Dari Beranda, pilih Pantau lamaran siswa. Buka salah satu lamaran untuk melihat status, catatan seleksi, dan riwayatnya. Keputusan seleksi dicatat oleh industri pemilik lowongan.',
      action: { label: 'Buka Lamaran siswa', destination: ['SchoolApplications'] },
    },
  ],
  industri: [
    {
      id: 'publish',
      question: 'Apa yang diperlukan untuk menerbitkan lowongan?',
      keywords: 'buat lowongan publikasi kuota tenggat persyaratan keterampilan wajib',
      answer: 'Gunakan akun industri yang sudah terverifikasi. Isi judul, deskripsi, lokasi, sistem kerja, kuota, tenggat, dan setidaknya satu syarat keterampilan. Untuk tiap syarat, pilih jenis, nilai minimum, dan bobotnya.',
      action: { label: 'Buka formulir lowongan', destination: ['VacancyForm'] },
    },
    {
      id: 'evidence',
      question: 'Kenapa profil atau bukti karya pelamar tidak bisa dibuka?',
      keywords: 'izin privasi berkas unduh pdf persetujuan ditarik ditolak lamaran',
      answer: 'Di Pelamar, ketuk Lihat profil untuk melihat ringkasan dan karya yang dibagikan. Akses mengikuti persetujuan siswa dan status lamarannya. Akses berakhir jika siswa menarik lamaran atau industri menolaknya. Riwayat seleksi tetap tersedia di rincian lamaran.',
      action: { label: 'Buka Pelamar', returnToRoot: true, destination: ['IndustryRoot', { screen: 'Pelamar' }] },
    },
    {
      id: 'closed',
      question: 'Apakah saya masih bisa menyeleksi setelah lowongan ditutup?',
      keywords: 'tutup lowongan tenggat kuota proses seleksi kadaluarsa batas waktu',
      answer: 'Ya, lamaran yang sudah masuk tetap bisa diproses sesuai status dan kuota. Penutupan dan tenggat hanya menghentikan lamaran baru. Buka Pelamar, lalu pilih lamaran yang ingin kamu proses.',
      action: { label: 'Buka Pelamar', returnToRoot: true, destination: ['IndustryRoot', { screen: 'Pelamar' }] },
    },
  ],
};

export function helpQuestions(user, query) {
  const roles = roleTopics[user?.role] ?? [];
  const account = accountTopics.filter(question => user || !question.signedIn);
  const available = user?.canUseApp ? [...roles, ...account] : [...account, ...roles];
  const terms = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return available.filter(({ question, keywords, answer }) => {
    const text = `${question} ${keywords} ${answer}`.toLowerCase();
    return terms.every(term => text.includes(term));
  }).map(question => {
    const canOpen = question.signedIn ? Boolean(user) : Boolean(user?.canUseApp);
    const action = canOpen ? question.action : undefined;
    if (action && question.id === 'verification' && !user.canUseApp) {
      return { ...question, action: { ...action, returnToRoot: true, destination: ['Pending'] } };
    }
    return { ...question, action };
  });
}
