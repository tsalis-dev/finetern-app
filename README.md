<p align="center">
  <img src=".github/assets/hero-banner.png" alt="Finetern — Rekrutmen Magang Berbasis Bukti Karya & AI" width="100%" />
</p>

# Finetern — Platform Magang SMK Berbasis Bukti Karya & AI Mentor

**Finetern** adalah aplikasi mobile Android dan layanan backend untuk ekosistem rekrutmen magang siswa SMK. Aplikasi ini menghubungkan **Siswa SMK**, **Sekolah/Guru Pembimbing**, **Mitra Industri**, dan **Admin Platform** dalam satu alur transparan berbasis **bukti karya nyata yang tervalidasi guru**, **pencocokan keterampilan mikro (*weighted matching*)**, serta **AI Mentor adaptif bertenaga Google Gemini**.

> Proyek Mata Kuliah **IK300 Mobile Programming** — Universitas Pendidikan Indonesia.

---

## Unduh Aplikasi (Android APK)

| Tautan | Keterangan |
| --- | --- |
| **[Download Finetern APK (Android)](https://expo.dev/artifacts/eas/RhK6uqAtS9CKymobLyENs-8HCKm0HHB6U3mwZz5zRO4.apk)** | File installer `.apk` siap pasang di perangkat Android |
| **[Halaman Build Expo EAS](https://expo.dev/accounts/abayjpeg/projects/finetern-mobile/builds/014838fa-e449-470d-a0c7-c79dfbd0fd92)** | Detail build EAS Android resmi |
| **[Konsol Web Admin (`/admin/`)](https://finetern-app-705b1.containers.snapdeploy.app/admin/)** | Panel verifikasi institusi & kamus keterampilan |
| **[Cek Status Server (`/api/health`)](https://finetern-app-705b1.containers.snapdeploy.app/api/health)** | Cek kesiapan server cloud sebelum membuka aplikasi |

> **Catatan sebelum membuka aplikasi:** Server backend berjalan di cloud (SnapDeploy). Jika server sedang dalam mode *sleep*, buka tautan `/api/health` di atas dan tunggu sekitar **15–30 detik** hingga muncul respons `OK`, setelah itu APK siap digunakan dengan lancar.

### Cara Memasang APK di Android
1. Unduh file `.apk` melalui tautan **[Download Finetern APK](https://expo.dev/artifacts/eas/RhK6uqAtS9CKymobLyENs-8HCKm0HHB6U3mwZz5zRO4.apk)** langsung dari HP Android.
2. Buka file yang telah diunduh dari menu *Downloads* / *File Manager*.
3. Jika Android meminta izin pemasangan dari browser/file manager (*Install unknown apps*), aktifkan izin tersebut lalu tekan **Instal**.
4. Setelah selesai, buka aplikasi **Finetern** dari layar utama HP.

---

## Pratinjau Aplikasi

| Beranda Siswa & Akses Cepat | Validasi Karya Guru & Skill Meter |
| :---: | :---: |
| ![Beranda Siswa Finetern](.github/assets/preview-beranda-siswa.png) | ![Validasi Karya Guru & Skill Meter](.github/assets/preview-validasi-guru.png) |
| **Smart Matching 92% & Lowongan** | **AI Mentor Google Gemini & Mini Proyek** |
| ![Smart Matching & Lowongan Finetern](.github/assets/preview-smart-matching.png) | ![AI Mentor Google Gemini Finetern](.github/assets/preview-ai-mentor.png) |

<p align="center">
  <img src=".github/assets/preview-admin-console.png" alt="Konsol Web Admin & Rantai Verifikasi 4 Tingkat" width="85%" />
  <br />
  <em>Konsol Web <code>/admin/</code> &amp; Rantai Verifikasi 4 Tingkat (Admin Web → Koordinator → Guru → Siswa SMK)</em>
</p>

---

## Fitur Utama

- **Rantai Kepercayaan 4 Tingkat:** Verifikasi berjenjang mulai dari **Admin Web** (menyetujui institusi sekolah & industri via bukti SK/legalitas), **Koordinator Sekolah** (menyetujui guru), hingga **Guru Pembimbing** (menyetujui siswa di sekolahnya).
- **Portofolio Bukti Karya & Validasi Guru:** Siswa mengunggah bukti proyek (foto/PDF privat atau tautan). Guru memeriksa bukti, dapat meminta revisi berversi, lalu menetapkan skor objektif `1–100` yang mengisi **Skill Meter** tervalidasi.
- **Smart Matching Objektif (Deterministik):** Persentase kecocokan dihitung di backend menggunakan rumus rata-rata tertimbang (*weighted scoring*) berdasarkan skor tervalidasi guru dibandingkan nilai minimum dan bobot yang dipasang industri. Siswa dinyatakan layak melamar jika **`match_rate >= 80%`** dan **seluruh keterampilan wajib terpenuhi**.
- **AI Mentor Adaptif (Google Gemini):** Jika skor siswa belum memenuhi target lowongan, AI Mentor otomatis menganalisis kekurangan poin dan menyusun modul belajar personal, mini proyek yang terhubung ke formulir portofolio, serta 3 soal latihan dengan pembahasan. Modul tersimpan juga mendukung **Mode Baca Luring**.
- **Kontrol Privasi Berbasis Persetujuan:** Saat melamar, siswa menyetujui pembagian profil dan bukti karya secara eksplisit. Jika lamaran ditolak atau ditarik siswa, akses industri terhadap berkas bukti dan foto otomatis dicabut oleh server (`HTTP 403`).

---

## Panduan Penggunaan Aplikasi

### 1. Memulai & Mendaftar Akun
1. Buka aplikasi **Finetern**, tekan **Buat akun baru** (atau **Masuk** jika sudah memiliki akun).
2. Pilih peran sesuai kebutuhan: **Siswa**, **Sekolah / Guru**, atau **Industri**.
3. Isi formulir pendaftaran dengan data lengkap.
4. Setelah mendaftar, akun baru berstatus **`Menunggu verifikasi`** dan diarahkan ke layar **Status Verifikasi** hingga disetujui oleh pemeriksa yang berwenang.

---

### 2. Alur Admin Platform (Web `/admin/`)
1. Buka **[Konsol Web Admin](https://finetern-app-705b1.containers.snapdeploy.app/admin/)** melalui browser dan masuk dengan akun admin.
2. Pada daftar pengajuan **Sekolah** atau **Industri**, klik **Lihat bukti** untuk memeriksa dokumen SK/legalitas yang diunggah.
3. Pilih keputusan **Setujui** (menyetujui institusi sekaligus menunjuk pendaftar awal sebagai Koordinator/Perwakilan), **Minta revisi** dengan catatan, atau **Tolak**.
4. Admin juga dapat menambah/memperbarui **Kamus Keterampilan** serta melakukan **Reset Kata Sandi** akun jika pengguna lupa kata sandi.

---

### 3. Alur Sekolah / Guru Pembimbing
- **Pendaftaran Sekolah Baru (Calon Koordinator):**
  1. Pilih peran **Sekolah / Guru** → aktifkan opsi pendaftaran sekolah baru → isi Nama Sekolah, **NPSN (8 digit)**, alamat, dan kontak.
  2. Di halaman **Status Verifikasi**, unggah berkas **SK Penunjukan / Bukti Resmi Sekolah** (PDF/JPG/PNG, maks. 5 MB), lalu tunggu persetujuan Admin Web.
- **Setelah Disetujui (Dasbor Guru):**
  1. **Verifikasi Akun:** Buka antrean pengajuan untuk menyetujui akun **Siswa** (dan **Guru** tambahan khusus bagi Koordinator) di sekolah yang sama.
  2. **Penilaian Bukti Karya:** Buka tab/antrean **Bukti Karya**, pratinjau bukti gambar/PDF atau tautan proyek siswa, lalu pilih **Minta revisi** (sertakan catatan) atau **Setujui** dan masukkan skor objektif (`1–100`).
  3. **Pantau Lamaran Siswa:** Gunakan menu **Lamaran Siswa** untuk memantau progres magang siswa dari sekolah sendiri beserta filter status.

---

### 4. Alur Mitra Industri
- **Pendaftaran Perusahaan:**
  1. Pilih peran **Industri** → isi nama perusahaan, sektor, kota, nomor registrasi, dan kontak.
  2. Unggah dokumen legalitas perusahaan di layar **Status Verifikasi**, lalu tunggu persetujuan Admin Web.
- **Setelah Disetujui (Dasbor Industri):**
  1. **Buat Lowongan:** Masuk ke tab **Lowongan** → tekan tombol tambah → tentukan judul posisi, sistem kerja (`Onsite` / `Hybrid` / `Remote`), kuota, tenggat cepat (`+14`/`+30`/`+60` hari), serta daftar **Syarat Keterampilan** lengkap dengan status (`Wajib` / `Nilai Tambah`), **Nilai Minimum**, dan **Bobot**.
  2. **Seleksi Pelamar:** Buka tab **Pelamar** (otomatis diurutkan dari **Kecocokan tertinggi**). Tinjau **Profil & Bukti Karya** pelamar yang dibagikan, lalu perbarui status seleksi (`Diproses` → `Diterima` / `Ditolak`) disertai catatan.

---

### 5. Alur Siswa SMK
1. **Daftar & Verifikasi:** Pilih peran **Siswa**, pilih sekolah terverifikasi dari daftar, isi NISN, jurusan, dan kelas, lalu tunggu persetujuan guru sekolah.
2. **Ajukan Karya Portofolio:**
   - Dari **Beranda** atau tab **Karya**, tekan **Ajukan karya**.
   - Pilih keterampilan mikro yang diklaim, tulis judul & deskripsi proyek, lampirkan berkas bukti (JPG/PNG/PDF, maks. 5 MB) atau tautan proyek, lalu kirim.
   - Jika guru memberi catatan revisi, buka detail karya untuk mengirim perbaikan versi terbaru.
3. **Cari & Filter Lowongan Magang:**
   - Buka tab **Magang** → gunakan pencarian dan **Filter** (sistem kerja, hanya lowongan siap dilamar, urutan terbaru/kecocokan/tenggat).
   - Ketuk ikon simpan (*bookmark*) untuk menyimpan lowongan ke tab **Disimpan**.
4. **Tingkatkan Skor dengan AI Mentor (Google Gemini):**
   - Jika pada detail lowongan masih ada keterampilan di bawah target minimum, tekan **Pelajari kekurangan dengan AI Mentor**.
   - Pelajari tab **Materi** (tersedia juga dalam **Mode Baca Luring** saat koneksi terputus), kerjakan 3 soal **Latihan**, dan manfaatkan pintasan **Mini Proyek** untuk langsung mengajukan karya baru ke guru.
5. **Melamar & Mengelola Privasi:**
   - Pada lowongan yang memenuhi syarat (`>= 80%` & semua skill wajib terpenuhi), tekan **Lamar lowongan** dan centang persetujuan berbagi profil & bukti karya.
   - Pantau status di **Lamaran saya**; kapan pun diperlukan, siswa dapat **Menarik lamaran** sehingga akses berkas bukti oleh industri langsung dihentikan.

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| --- | --- |
| **Mobile App** | React Native `0.86.3`, Expo SDK `57`, React Navigation `7`, Zustand `5`, Axios, `expo-secure-store`, `react-native-svg` |
| **Backend API & Admin Web** | Node.js, Express `5`, `jsonwebtoken` (JWT HS256), `bcryptjs`, `multer`, `express-rate-limit` |
| **Database** | MySQL `8` (`mysql2/promise`, 22 tabel aplikasi, migrasi berversi) |
| **AI Mentor** | Google Gemini (`@google/genai`) |
| **Deployment** | Docker (`Dockerfile`), SnapDeploy (Backend Cloud), Aiven (MySQL Cloud), Expo EAS (Android APK) |

---

## Struktur Source Code

```text
.
├── backend/                # REST API Express 5, konsol web /admin/, skrip DB & tes otomatis
│   ├── public/admin/       # Antarmuka web verifikasi institusi & kamus keterampilan
│   ├── scripts/            # Bootstrap cloud DB, migrasi, seed kamus skill, buat/reset admin
│   ├── src/                # Config, controllers, middleware, routes, services, utils
│   └── test/               # Pengujian otomatis backend
├── database/               # Skema SQL utama (schema.sql), migrasi berversi, & seed contoh
├── mobile/                 # Aplikasi Android React Native (Expo SDK 57)
│   ├── assets/             # Ikon, adaptive icon, splash screen, & geometri logo
│   ├── src/                # Komponen UI, navigasi, layar per peran, store, layanan API, tema
│   ├── test/               # Pengujian otomatis mobile
│   ├── app.json            # Konfigurasi aplikasi Expo & Android
│   └── eas.json            # Konfigurasi build Android APK (EAS)
├── Dockerfile              # Image produksi untuk deploy backend + schema SQL
├── railway.json            # Konfigurasi deploy opsional Railway
└── render.yaml             # Konfigurasi deploy opsional Render
```

---

## Menjalankan & Membangun dari Source Code

### 1. Backend Lokal
```bash
cd backend
npm ci
cp .env.example .env
# Isi konfigurasi MySQL (DB_*), JWT_SECRET, dan GEMINI_API_KEY di backend/.env
npm run db:migrate
npm run db:seed-skills
npm run admin:create -- --email admin@contoh.id
npm start
```
Konsol admin lokal tersedia di `http://localhost:5000/admin/`.

### 2. Mobile (Mode Pengembangan)
```bash
cd mobile
npm ci
cp .env.example .env
# Setel EXPO_PUBLIC_API_URL ke alamat backend (lokal atau cloud)
npx expo start
```

### 3. Build Android APK (Expo EAS)
```bash
cd mobile
npx eas-cli build -p android --profile preview
```
> Pastikan tidak ada file `.env.local` lokal yang menimpa `EXPO_PUBLIC_API_URL` produksi saat menjalankan build EAS.
