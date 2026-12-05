# Handover pengembangan Finetern

Diperbarui 5 Desember 2026. Branch pengembangan `develop` dan branch rilis `main`. [Repository Finetern](https://github.com/tsalis-dev/finetern-app)

Finetern adalah platform rekrutmen magang siswa SMK berdasarkan bukti karya, pencocokan keahlian mikro, dan rekomendasi belajar adaptif melalui Gemini. Proyek IK300 Mobile Programming, Universitas Pendidikan Indonesia. Nama aplikasi yang dipakai kode dan dokumentasi adalah Finetern.

## Status saat ini

**Arahan pemilik 18 November 2026: Tahap 6 ditunda sampai ada perintah eksplisit dari pemilik untuk menjalankannya.** Prioritas saat ini adalah perombakan UI/UX. Arahan terbaru menyerahkan riset referensi profesional (termasuk Mobbin) kepada pengembang, dengan adaptasi pada identitas Finetern dan pekerjaan bertahap; tidak perlu menunggu pemilik memilih satu template. Instruksi melanjutkan desain tidak memberi izin memulai pengujian siklus penuh atau build APK pada Tahap 6. Pemeriksaan yang diperlukan untuk perubahan UI/UX tetap mengikuti lingkup perubahan tersebut.

Masalah UX yang disampaikan pemilik: terlalu banyak informasi dan tindakan bercampur dalam satu halaman sehingga alur membingungkan, termasuk bagi pemilik yang sudah memahami aplikasi. Peta tugas, tujuan halaman siswa, referensi, kekurangan fitur, dan urutan pengerjaan dicatat di [perombakan UX bertahap](docs/PEROMBAKAN_UX_BERTAHAP.md). Putaran pertama merapikan daftar/detail lamaran: status dan tombol penarikan didahulukan, catatan seleksi jelas, kecocokan/profil/bukti/riwayat bisa dibuka, serta konfirmasi menjelaskan akibat penarikan. Fitur penarikan sebenarnya sudah ada tetapi sebelumnya tersembunyi jauh di bawah rincian. Izin server, versi, kuota, bukti, dan riwayat tetap dipertahankan. Pengamanan pemuatan ulang setelah keputusan berhasil mencegah kontrol dengan izin lama tetap tampil. 38 tes mobile, sembilan tes backend lamaran pada database uji terpisah, dan export Android/Hermes lulus. Daftar/detail status Ditarik, rincian, riwayat, dan refresh diperiksa pada emulator; kedua lamaran demo sudah Ditarik sebelum pemeriksaan. Konfirmasi tindakan aktif diperiksa pada tes komponen, tanpa mengubah lamaran demo. Batas pemeriksaan ada di dokumen tersebut.

Putaran kedua menambahkan **Edit profil siswa**. Biodata dan foto berada di formulir tersendiri. Identitas terverifikasi, akses status verifikasi, dan tindakan akun tersedia di tab Profil. Foto tersimpan privat dan tampil di Profil serta pintasan Beranda. Database demo sudah memakai schema v6 setelah backup dan uji pemulihan. Untuk database lain yang masih v5, jalankan `npm run db:migrate` dari folder backend.

Putaran ketiga memperjelas **Beranda siswa** dengan satu tindakan utama berdasarkan aktivitas tersimpan serta pintasan langsung ke Karya saya, Lamaran saya, dan Materi belajar. Prioritas dimulai dari perbaikan karya, lalu materi dengan latihan yang belum lulus, pengajuan karya pertama, dan pencarian lowongan. [Peta perombakan UX](docs/PEROMBAKAN_UX_BERTAHAP.md)

Putaran keempat memperbarui **pencarian dan detail lowongan**. Siswa dapat menghapus pencarian, mengenali kuota penuh dan riwayat lamaran, serta membuka persyaratan keterampilan. Persetujuan berbagi tersedia setelah memilih Lamar lowongan.

Putaran kelima memperbarui **Karya siswa**. Daftar karya memiliki filter status, sedangkan detail menampilkan tindakan perbaikan dekat catatan guru. Form pengajuan memisahkan isi proyek dari bukti, menampilkan berkas yang dipilih, dan meminta konfirmasi sebelum membuang isian.

Pembaruan **Materi belajar** membagi modul menjadi Materi, Latihan, dan Mini proyek. Latihan tampil satu soal per layar serta menampilkan hasil dan pembahasan setelah jawaban tersimpan. Mini proyek membuka formulir Karya dengan judul dan keterampilan terisi.

Alur **pemeriksaan karya guru** dimulai dari antrean Menunggu di Beranda. Rincian pengajuan memisahkan Bukti karya dan Penilaian. Guru memilih keputusan sebelum mengisi catatan, lalu mengisi nilai 1–100 jika menyetujui karya.

Alur **verifikasi akun** membuka pengajuan Menunggu dari Beranda. Koordinator dapat menyaring pengajuan Siswa dan Guru, sementara guru memeriksa siswa di sekolahnya. Rincian memisahkan identitas dan keputusan, dengan status serta catatan pemeriksa di bagian atas. Konfirmasi mencantumkan nama pengaju dan akibat keputusan. Jika data berubah selama pemeriksaan, aplikasi meminta pemeriksa membuka rincian terbaru.

Layar **Pantau lamaran siswa** kini memakai panel ringkasan burgundy, filter pil, dan kartu yang mendahulukan nama serta kelas siswa. Pemeriksaan di emulator mencakup filter, keadaan kosong, rincian, riwayat, dan pilihan filter saat kembali dari rincian. Pola visualnya tercatat di [panduan desain visual](docs/DESAIN_VISUAL_BURGUNDY.md). Urutan berikutnya adalah alur industri dan Pengaturan.

Pola visual Lamaran Siswa sudah diperluas ke seluruh aplikasi mobile. Beranda, daftar, formulir, rincian, profil, autentikasi, dan materi belajar berbagi token tipografi, bentuk kontainer, dan kontrol. Panel burgundy memberi penekanan pada ringkasan dan fokus utama. Alur peran serta kontrak data mengikuti implementasi yang sudah ada.

**Aktivitas** tersedia dari lonceng Beranda siswa, guru, dan industri. Pengguna yang sedang menunggu verifikasi dapat membukanya dari layar Status verifikasi. Aktivitas mengambil peristiwa yang sudah tersimpan dan mengikuti izin akses yang berlaku. Mengetuk aktivitas menyimpan status baca per akun dan membuka rincian sumbernya. Database demo memakai schema v7 setelah backup dan uji pemulihan.

**Pengaturan** tersedia dari ikon roda gigi di Profil dan dari Status verifikasi untuk akun yang menunggu. Ketiga peran dapat mengganti kata sandi dengan memverifikasi sandi saat ini, mengatur tanda belum dibaca, dan melihat penjelasan berbagi data sesuai peran. Kata sandi baru mengakhiri sesi lama di semua perangkat. Database demo dimigrasikan ke schema v8 dengan prosedur backup dan uji pemulihan.

**Pusat Bantuan** tersedia di Pengaturan dan Status verifikasi. Siswa, guru, dan industri mendapat pertanyaan sesuai perannya, dengan pintasan ke layar yang tersedia untuk akunnya. Layar masuk menyediakan panduan masuk dan memilih peran. Pertanyaan dan pencarian tersimpan di aplikasi.

**Simpan lowongan** tersedia di daftar dan rincian Magang. Tab Disimpan menampilkan simpanan pribadi akun siswa beserta status terkini, termasuk lowongan yang ditutup atau kedaluwarsa. Database demo sudah memakai schema v9 setelah backup dan uji pemulihan. Untuk database lain yang masih v8, jalankan `npm run db:migrate` dari folder `backend` sebelum menjalankan backend terbaru.

**Profil portofolio siswa** menempatkan ringkasan identitas, keahlian terverifikasi, dan tiga karya terbaru yang dinilai guru di atas biodata dan pengaturan akun. Industri dapat membuka **Lihat profil** langsung dari Pelamar untuk membaca ringkasan identitas dan karya yang dibagikan saat melamar. Halaman memakai persetujuan dan izin lamaran yang sudah berlaku.

**Materi Gemini versi 2** menyesuaikan contoh dengan nilai awal dan target siswa, memakai satu skenario magang, dan menambahkan praktik singkat dengan hasil yang bisa diperiksa. Tab Materi menyajikan tautan dokumentasi per keterampilan, termasuk pada modul yang sudah tersimpan. [Dokumentasi AI Mentor](docs/TAHAP_5_GEMINI_DAN_KUIS.md)

Layar pembuka terbaru selesai pada 18 November mengikuti rekaman referensi pemilik: ilustrasi isometrik buku karya, perisai penilaian, dan koper magang tersusun secara bertahap, disusul teks singkat serta tombol Masuk/Buat akun baru. `WelcomeScene` memakai SVG dan `useWelcomeMotion` memakai Animated native driver dengan siklus 6,4 detik. Animasi berhenti ketika layar tidak aktif dan mengikuti Reduce motion. Tombol Masuk membuka pilihan peran, sedangkan tautan Masuk dari formulir pendaftaran juga menuju pilihan peran. Versi foto sebelumnya menjadi arsip aset. Seluruh 28 tes mobile dan export Android/Hermes final lulus. Gerakan dan Reduce motion diperiksa melalui perbandingan frame native, serta kedua jalur navigasi diperiksa pada emulator. Rincian ada pada [panduan branding](docs/branding/README.md).

Perapian susunan 5 November mengganti pengulangan kartu besar pada Beranda siswa, daftar lowongan, karya, lamaran, serta Detail Materi dengan baris berpemisah tipis dan isi seperti artikel. Mini proyek dan kontrol kuis tetap memiliki penekanan; burgundy, logo, serta navbar mengambang dipertahankan. Referensi terbaru yang disetujui: Things, Linear Mobile, dan Readwise Reader. Filter status mendatar, catatan panjang tersedia di detail, dan pintasan Bekal keterampilan → Lihat semua langsung membuka tab Keterampilan. Komponen daftar bersama juga dipakai antrean guru dan lowongan/pelamar industri. Seluruh 24 tes mobile dan bundling Android/Hermes final lulus; pintasan, filter, akses detail/catatan, formulir mini proyek, radio kuis, antrean guru, kuota industri, serta batas akses pelamar ditarik diperiksa di emulator. Tidak ada pengiriman kuis/karya/keputusan atau permintaan Gemini baru. Rincian dan batas pemeriksaan ada pada [panduan desain visual](docs/DESAIN_VISUAL_BURGUNDY.md).

Logo F lipatan halaman yang disetujui pemilik diterapkan sebagai vektor `BrandLogo`, dengan sumber `mobile/assets/brand/mark.json` dan master SVG. Pembuka, pemilihan peran, dan login memakai identitas burgundy baru; logo juga tampil pada Beranda siswa, header form utama, serta loading sesi. Login menyediakan penanda peran/Ganti dan toggle sandi; autentikasi serta pemetaan role server tetap sama. Ikon umum, adaptive Android (termasuk monochrome), serta favicon diekspor dari geometri yang sama. Seluruh 24 tes mobile dan bundling Android/Hermes lulus. Pembuka/pilih peran/login, toggle sandi dengan teks dan keyboard, validasi kosong, tautan daftar, serta login tiga peran diperiksa di emulator. [Panduan aset dan referensi login](docs/branding/README.md). Perubahan ikon launcher perlu build native berikutnya; iOS serta build APK belum diperiksa pada perubahan ini.

Versi visual 4 November memakai referensi Task Management dan Ajheryuk pada Beranda, daftar Magang, serta Detail Materi. Susunan kartu versi itu telah digantikan perapian 5 November di atas. Pencarian ringkas, status kelayakan terpisah dari skor, hierarki tujuan/materi/mini proyek/kuis, dan navbar mengambang tetap menjadi dasar alur. Tidak ada dependensi baru atau perubahan API/aturan penilaian.

Perapian UI/UX sesuai wireframe yang disetujui sudah diterapkan. Pengguna tanpa sesi membuka perkenalan → pilih Siswa/Guru/Industri → login sesuai peran; peran respons server diperiksa sebelum token disimpan. Siswa memiliki empat tab mengambang Beranda/Magang/Karya/Profil, dengan Cari lowongan dan Lamaran saya di tab Magang. Riwayat belajar dibuka dari Beranda atau kebutuhan lowongan. Ikon SVG garis menggantikan emoji pada navigasi semua peran. Detail lowongan mengutamakan kelayakan melamar dan kekurangan syarat wajib, diikuti tindakan belajar, kemudian skor total. Halaman detail/form memakai tombol kembali di atas. Burgundy tetap #842D3E dengan permukaan netral hangat. Dependensi react-native-svg mengikuti Expo SDK 57. Seluruh 20 tes mobile serta bundling Android/Hermes lulus; alur perkenalan, login tiga peran, navbar, tab lamaran, jalur materi ke lowongan, dan detail kekurangan diperiksa pada emulator. Tampilan iOS belum diperiksa.

Tahap 1 selesai. Implementasi Tahap 2 tersedia: migrasi identitas guru pribadi, autentikasi nyata, profil, pendaftaran, dan verifikasi bertingkat melalui backend/mobile serta halaman admin. Database lokal sudah dimigrasi setelah backup berhasil dipulihkan dan diuji pada salinan; data lama dipertahankan. Admin lokal disiapkan sesuai pilihan pemilik; kredensial tidak disimpan di repository.

Tahap 3 tersedia: siswa mengajukan karya dengan foto/PDF atau tautan untuk satu keterampilan, guru sekolahnya memberi catatan dan penilaian, siswa dapat memperbaiki pengajuan, dan bukti/keputusan tersimpan per versi. Keterampilan tervalidasi hanya berasal dari penilaian karya terstruktur.

Tahap 4 tersedia: industri terverifikasi mengelola lowongan, siswa melihat kecocokan dari bukti karya dan melamar dengan persetujuan berbagi, industri mencatat seleksi, dan sekolah memantau status siswa sendiri. Database lokal sekarang v5 setelah backup dipulihkan serta migrasi diperiksa pada salinan. Syarat lamaran yang ditegaskan pengguna: skor minimal 80% **dan seluruh keterampilan wajib memenuhi nilai minimum**.

Pengujian backend/database dan mobile lulus, bundling Android/Hermes berhasil. **Pengguna meminta crosscheck langsung di HP dilakukan pada akhir pengembangan; jangan menjadikannya prasyarat untuk melanjutkan tahap berikutnya.** Revisi desain lengkap di Figma masih draft; warna primer kode burgundy `#842D3E` dengan permukaan putih/netral.

Untuk presentasi 5 November, data demo terpisah sudah disiapkan melalui API pada `finetern_demo_class`, backend port 5001, dengan akun siswa/guru/industri dan satu modul Gemini nyata tersimpan. Perintah `npm run demo:start` dari backend; akun/password hanya pada `backend/.local/finetern_demo_class/credentials.json`. Seluruh 51 tes backend lulus. Pemilik memilih emulator untuk proyektor dan mengizinkan persiapan serta restart. Aktivasi administrator 4 November berhasil: HypervisorPlatform dari Disabled menjadi Enabled, virtualisasi firmware aktif, konfigurasi boot default tidak diubah, RestartNeeded=true. **Restart dan verifikasi emulator selesai 4 November:** WHPX usable (kode 0), hypervisor berjalan, AVD berhasil boot, Expo Go SDK 57 terpasang, dan Finetern memakai API demo port 5001/Metro 8082. Login/logout siswa, guru, industri; lowongan/matching; modul; kuis beserta pembahasan; formulir mini proyek; antrean/form penilaian guru; dan detail bukti/form seleksi industri diperiksa langsung. Satu kuis tersimpan 100/100; matching tetap 91,42% dan nilai guru 55. Karya pending dan lamaran contoh dipertahankan. Catatan pemeriksaan lokal: `backend/.local/finetern_demo_class/native-demo-check.json`. Pemilih berkas, pengiriman keputusan final lewat UI, serta build APK belum dicrosscheck pada sesi ini. Status lokal ada di `backend/.local/finetern_demo_class/emulator-acceleration-status.json`. Jangan mengubah BIOS, menonaktifkan fitur keamanan, atau mengulang seed demo. Tunggu boot Android selesai sebelum menjalankan Expo. Tombol Tools Expo Go dapat menutupi tombol Keluar header; untuk presentasi gunakan Profil → Keluar dari akun.

Tahap 5 tersedia: AI Mentor membuat materi Gemini dari kekurangan keterampilan pada lowongan, menyediakan mini proyek dan tiga soal latihan, serta menyimpan progres pribadi. Pembuatan materi nyata dengan key lokal berhasil diuji. Kuis tidak mengubah nilai guru atau matching. Seluruh fitur tersebut memakai data nyata. Guru mempunyai antrean “Verifikasi Akun”, “Bukti Karya”, serta pemantauan lamaran siswa yang terpisah. Akun pending hanya dapat membuka status/perbaikan pengajuan akun.

## Keputusan produk dan arsitektur

- Sekolah/industri diperiksa admin platform secara manual.
- Guru mempunyai akun pribadi; koordinator sekolah menyetujui guru lain di sekolahnya.
- Guru approved memeriksa siswa sekolahnya sendiri.
- Pendaftar pertama tidak otomatis menjadi koordinator. Admin menyetujui institusi dan menunjuk perwakilan awal dalam satu transaksi.
- Persetujuan akun, konfirmasi email, dan validasi keterampilan proyek adalah hal berbeda.
- `needs_revision` dapat diperbaiki, `rejected` final dan diarahkan menghubungi pengelola.
- Satu guru/satu sekolah dan satu perwakilan/satu industri untuk MVP.
- Industri hanya melihat rincian profil dan karya relevan melalui lamaran dengan persetujuan siswa; akses tersebut berhenti setelah penolakan atau penarikan. Status, catatan, dan skor ringkas tetap menjadi riwayat.
- Semua perubahan yang selesai diuji harus di-commit dan di-push ke `develop` sesuai instruksi pemilik.

## Teknologi dan batasan

| Bagian | Pilihan |
| --- | --- |
| Mobile | Expo SDK 57, React Native 0.86.3, React 19.2.3 |
| Navigasi | React Navigation 7 Native Stack dan Bottom Tabs; jangan memakai expo-router |
| Sesi | Zustand 5, token native di Expo SecureStore; AsyncStorage hanya untuk membersihkan sesi demo lama |
| HTTP | Axios; `EXPO_PUBLIC_API_URL` untuk alamat backend di HP |
| Desain | Token `mobile/src/utils/theme.js`; burgundy, hierarki netral, jarak konsisten |
| Backend | Node.js, Express 5, controller/service/routes/middleware |
| Database | MySQL 8, mysql2/promise pool, schema v9 |
| Auth | bcrypt 10, JWT HS256 issuer/audience, pemeriksaan identitas terbaru per permintaan |
| Bukti institusi | Multer, privat di `backend/private-verifications/`, PDF/JPG/PNG maksimal 5 MB |
| Portofolio | Berkas privat `backend/private-portfolios/`, versi/riwayat penilaian; ImagePicker, DocumentPicker, FileSystem, Sharing di mobile |
| AI | `@google/genai`; jangan mengganti dengan SDK `@google/generative-ai` lama |
| Respons | `{success,message,data}`, kecuali unduhan attachment |

Role SQL `sekolah` digunakan untuk akun guru pribadi. Koordinator adalah posisi pada `school_memberships`. Terdapat 22 tabel aplikasi dan satu tabel metadata migrasi. Siswa menggunakan `sekolah_id` dan industri menggunakan `sektor_industri` serta `kota_domisili`.

## Panduan utama

- [Autentikasi, menjalankan aplikasi, admin, kontrak API, dan pengujian](docs/TAHAP_2_AUTENTIKASI_DAN_PROFIL.md)
- [Aturan verifikasi dan cara pemeriksaan manual](docs/VERIFIKASI_AKUN_DAN_INSTITUSI.md)
- [Alur karya, aturan nilai keterampilan, bukti privat, dan API Tahap 3](docs/TAHAP_3_PORTOFOLIO_DAN_VALIDASI.md)
- [Lowongan, matching, persetujuan berbagi bukti, dan seleksi Tahap 4](docs/TAHAP_4_LOWONGAN_MATCHING_DAN_LAMARAN.md)
- [Materi Gemini, kuis, konfigurasi key, dan batas permintaan Tahap 5](docs/TAHAP_5_GEMINI_DAN_KUIS.md)
- [Data terpisah dan urutan demo kelas 5 November 2026](docs/DEMO_KELAS.md)
- [Riset desain, tujuan halaman, kekurangan fitur, dan perombakan UX bertahap](docs/PEROMBAKAN_UX_BERTAHAP.md)
- [Model database, migrasi, backup, dan seed](database/README.md)

Backend: `cd backend`, `npm ci`, konfigurasi `.env`, `npm start`. Admin lokal: [http://localhost:5000/admin/](http://localhost:5000/admin/). Jangan membagikan password di chat/Git; buat/reset melalui `npm run admin:create -- --email <alamat> [--reset-password]` pada terminal interaktif.

Mobile: `cd mobile`, `npm ci`, isi `.env` mengikuti `.env.example` bila memakai HP, `npx expo start`. Backend dan HP harus saling terjangkau. `10.0.2.2` hanya untuk emulator Android.

Seed khusus pengembangan mempunyai tujuh akun pending dengan password contoh `password123`; bukan akun institusi yang sudah disahkan. Data lama tidak otomatis dibuat approved. Jangan menjalankan seed pada data pengguna nyata.

## Roadmap

- [x] Tahap 1: fondasi, schema awal, dan kerangka navigasi.
- [x] Tahap 2: implementasi akun nyata, profil, pendaftaran/verifikasi, dan pemeriksaan otomatis; uji HP fisik masih terbuka.
- [x] Tahap 3: unggah bukti karya, klaim keterampilan, revisi/riwayat, penilaian guru, dan integrasi mobile; crosscheck HP ditunda sampai akhir.
- [x] Tahap 4: lowongan, persyaratan, matching, persetujuan berbagi bukti, lamaran/seleksi, kuota, dan pemantauan sekolah; crosscheck HP ditunda sampai akhir.
- [x] Tahap 5: modul Gemini, mini proyek, kuis formatif, progres pribadi, cache/kuota, dan pengujian koneksi nyata; crosscheck HP ditunda sampai akhir.
- [ ] Tahap 6: pengujian siklus penuh dan build APK. **Ditunda atas instruksi pemilik; mulai hanya setelah perintah eksplisit darinya.**

Rumus matching: `sum(min(1, p_i / m_i) * w_i) / sum(w_i) * 100%`. Batas lamaran 80% dan semua keterampilan wajib harus memenuhi minimum. Nilai berasal dari karya approved yang dinilai guru; syarat kosong tidak membuat siswa otomatis cocok. Hasil kuis tidak otomatis memvalidasi bukti proyek.

## Melanjutkan pekerjaan

Baca arahan pemilik terbaru dan kode terkait sebelum mengubah fitur. Pekerjaan aktif adalah perombakan UI/UX berdasarkan referensi dan alur yang dibahas bersama pemilik, dengan perhatian pada kejelasan halaman siswa dan pengelolaan profil. Tahap 6 tetap ditunda sampai pemilik memerintahkannya secara eksplisit. Hasil kuis adalah progres belajar, bukan validasi proyek; jangan mengubah sumber matching menjadi cache/kuis. Pertahankan izin bukti melalui lamaran, versi lowongan/lamaran, kuota, serta pemeriksaan `canUseApp` di server. Penyembunyian tombol bukan otorisasi.

Jalankan pemeriksaan sesuai perubahan. Jangan commit `.env`, password awal, backup database, berkas privat, artefak build/browser, atau token. Audit Expo SDK 57 masih mempunyai temuan transitif; tindak lanjut upgrade SDK memerlukan pengujian tersendiri, bukan `npm audit fix --force`.
