# Demo Finetern

Arahan pemilik 18 November 2026: Tahap 6 berupa pengujian siklus penuh dan build APK ditunda sampai ada perintah eksplisit dari pemilik. Prioritas pengembangan saat ini adalah perombakan UI/UX. Panduan demo ini menjelaskan penggunaan versi yang tersedia.

## Pemeriksaan ulang 17 November 2026

Untuk presentasi 18 November, implementasi terakhir berada pada commit `6568683` di branch `develop`. Tahap 1–5 tersedia, sedangkan Tahap 6 mencakup pengujian siklus penuh pada perangkat fisik dan build APK. Pembaruan terakhir meliputi logo, login sesuai peran, navbar mengambang, daftar tanpa kartu besar, dan materi dengan susunan artikel.

MySQL, backend demo port 5001, Expo Metro port 8082, dan emulator Medium_Phone_API_37.0 berhasil dinyalakan kembali. Login siswa berhasil. Seluruh 24 tes mobile dan 51 tes backend kembali lulus. Modul Gemini tersimpan berstatus siap. Pembuatan materi baru melalui provider belum diperiksa ulang pada sesi ini.

Kondisi data saat diperiksa: tiga karya approved dan satu pending, nilai UI 85/API 55/Git 75, lowongan Mobile Developer Intern dengan matching 91,42% dan syarat wajib belum terpenuhi. Lamaran Frontend Intern berstatus dalam proses. Lamaran UI Mobile Intern berstatus ditarik dan tetap tercatat sebagai sudah dilamar. Pakai lowongan utama untuk alur penilaian lalu melamar. Password berada pada berkas kredensial lokal yang disebutkan di bawah.

Pemilik memilih **emulator Android Studio** untuk ditampilkan lewat proyektor laptop. Gunakan Expo Go yang sesuai **SDK 57**, MySQL Laragon, dan backend lokal. Tidak perlu membuat APK untuk demonstrasi melalui Expo Go. Android Studio menyediakan perangkat virtual; Expo menjalankan aplikasi dan backend menyediakan data. Panduan resmi: [menjalankan pada emulator Android](https://docs.expo.dev/workflow/android-studio-emulator/) dan [Expo Go sesuai SDK](https://expo.dev/go?platform=android&device=false&sdkVersion=57).

**Persiapan emulator:** AVD tersedia, tetapi percobaan awal berhenti sebelum boot karena belum ada hypervisor yang dapat dipakai. Pemeriksaan menunjukkan AMD Ryzen 5 6600H mendukung virtualisasi dan virtualisasi firmware sudah aktif. Pengguna mengizinkan persiapan emulator dan bersedia restart. Jalur yang dipilih adalah Windows Hypervisor Platform sesuai [panduan resmi Android](https://developer.android.com/studio/run/emulator-acceleration#vm-windows), dengan konfirmasi administrator Windows dan tanpa restart otomatis. Hasil aktivasi lokal dicatat pada backend/.local/finetern_demo_class/emulator-acceleration-status.json. Jangan menyatakan emulator siap sebelum akselerasi dan boot berhasil diperiksa kembali setelah restart.

**Hasil setelah restart 4 November:** Windows Hypervisor Platform aktif, pemeriksaan akselerasi memberi kode 0 dengan WHPX installed and usable, AVD Medium_Phone_API_37.0 berhasil boot, Expo Go SDK 57 terpasang, dan Finetern berhasil dibuka. Pengaturan boot hypervisor tetap default. Tidak perlu mengulang aktivasi atau restart untuk sesi yang sudah berjalan ini.

Untuk memeriksa ulang akselerasi bila diperlukan:

```powershell
& "$env:USERPROFILE/AppData/Local/Android/Sdk/emulator/emulator.exe" -accel-check
```

Pemeriksaan ini sudah menghasilkan kode 0 pada laptop ini. Saat menjalankan ulang, nyalakan MySQL, backend demo, dan emulator terlebih dahulu; tunggu Android selesai boot sebelum membuka proyek lewat Expo. Jika muncul device offline karena Android masih boot, tunggu layar beranda Android lalu jalankan ulang Expo.

## Data demonstrasi yang sudah disiapkan

Database `finetern_demo_class` terpisah dari `finetern_db`; backend demo memakai port **5001**, backend utama tetap 5000. Semua nama, institusi, bukti, penilaian, dan lowongan demo adalah simulasi kelas. Alur aplikasi tetap nyata: pendaftaran, persetujuan berjenjang, penilaian guru, matching, kuis, persetujuan berbagi karya, dan seleksi disimpan oleh backend/database.

Data demo dibuat melalui API aplikasi. Hanya akun admin awal dan kamus keterampilan yang disiapkan langsung pada database demo. Ilustrasi bukti institusi menggunakan ikon aplikasi, bukan dokumen sah. Tautan example.com adalah placeholder, bukan repository proyek nyata. Jangan menyajikan identitas, dokumen, atau nilai demo sebagai data terverifikasi dunia nyata.

Akun dan password ada pada file lokal **backend/.local/finetern_demo_class/credentials.json**. Password tidak masuk Git atau panduan ini. Akun demo:

| Peran | Email |
| --- | --- |
| Siswa aktif | siswa@demo.finetern.test |
| Guru | guru@demo.finetern.test |
| Koordinator | koordinator@demo.finetern.test |
| Industri | industri@demo.finetern.test |
| Siswa pending | pending@demo.finetern.test |
| Admin demo | admin@demo.finetern.test |

Admin demo masuk lewat [halaman admin demo](http://localhost:5001/admin/). Jangan memakai admin database utama untuk demo. Berkas unggahan dan rahasia demo berada di bawah backend/.local/finetern_demo_class dan diabaikan Git.

## Menjalankan ulang sebelum presentasi

1. Nyalakan MySQL di Laragon.
2. Dari root proyek, buka terminal backend:

```powershell
cd backend
npm run demo:start
```

### Alternatif HP Android

Hubungkan laptop dan HP ke Wi-Fi/hotspot yang sama. Pasang Expo Go Android untuk SDK 57 sebelum presentasi. Temukan IPv4 adaptor Wi-Fi laptop dengan `ipconfig`, lalu dari terminal kedua di root proyek:

```powershell
cd mobile
# Ganti placeholder dengan IPv4 laptop pada jaringan yang sama.
$env:EXPO_PUBLIC_API_URL = 'http://<IPv4-laptop>:5001/api'
npx expo start --go --port 8082
```

Pindai QR lewat Expo Go. Jika HP tidak dapat mengakses backend, coba buka `http://<IPv4-laptop>:5001/api/health` di browser HP; pastikan kedua perangkat saling terjangkau. Alamat 10.0.2.2 hanya untuk emulator. Tunnel Expo tidak otomatis menyediakan tunnel untuk backend MySQL/API.

### Emulator setelah akselerasi siap

Buka Android Studio → Device Manager → jalankan **Medium_Phone_API_37.0**. Tunggu sampai beranda Android muncul. Laptop ini mempunyai SDK di folder di bawah; sesuaikan bila dipindah ke laptop lain. Dari terminal kedua di root proyek:

```powershell
cd mobile
$env:ANDROID_HOME = Join-Path $env:USERPROFILE 'AppData/Local/Android/Sdk'
$env:EXPO_PUBLIC_API_URL = 'http://10.0.2.2:5001/api'
npx expo start --go --android --port 8082
```

Untuk proyektor, pilih Duplicate bila layar laptop dan proyektor ingin menampilkan tampilan yang sama, atau Extend lalu pindahkan jendela emulator ke layar proyektor. Tidak perlu menghubungkan HP atau melakukan mirroring.

Biarkan kedua terminal dan MySQL berjalan. Jika port dipakai layanan demo yang sudah aktif, gunakan layanan yang berjalan atau hentikan terminal demo sebelumnya dengan Ctrl+C. Jangan mengganti port backend tanpa menyamakan alamat API mobile.

Jika emulator sedang berada di beranda Expo Go, pilih proyek **Finetern** pada Development servers. Sesi siswa demo terbukti pulih ketika proyek dibuka kembali.

Expo Go untuk SDK 57 sudah terpasang pada emulator ini. Jika pada perangkat lain Expo Go terbaru meminta SDK lain, gunakan versi Android untuk SDK 57 dari tautan resmi di atas. Jangan upgrade SDK proyek menjelang presentasi. Jika emulator menampilkan sesi akun lama, keluar lalu masuk dengan akun demo.

Jika jaringan kelas bermasalah, setelah Expo Go terpasang gunakan `npx expo start --offline --go --android --port 8082` dengan alamat API yang sama. Backend/MySQL lokal tetap harus berjalan. Jangan menekan pembuatan materi baru saat offline; gunakan modul tersimpan.

Tombol Tools mengambang di pojok kanan atas berasal dari Expo Go. Untuk berganti akun saat presentasi, gunakan tab Profil, gulir ke bawah, lalu **Keluar dari akun**. Jika panel pengembang terbuka, tutup dengan X/Close.

Database demo **sudah disiapkan**. Untuk instalasi baru saja, dari backend jalankan `npm run demo:prepare`. Opsi `-- --with-ai` menambah satu pembuatan modul Gemini nyata dan memakai kuota provider. Persiapan menolak database/folder demo yang sudah ada, tidak melakukan reset atau menimpa data. Kegagalan persiapan meninggalkan data untuk pemeriksaan; jangan menghapus database utama.

Backend dan MySQL tetap diperlukan saat membuka materi tersimpan. Internet Google hanya diperlukan untuk membuat materi baru; membaca modul/kuis yang sudah tersimpan tidak memanggil Gemini lagi. Unduh Expo Go dan siapkan emulator sebelum masuk kelas.

## Urutan demo 7–10 menit

Versi UI terbaru membuka layar perkenalan saat sesi kosong. Tekan Masuk, pilih Siswa/Guru/Industri, lalu isi akun demo yang sesuai. Akun dengan peran berbeda mendapat pesan untuk mengganti pilihan. Navbar berbentuk panel mengambang dengan ikon garis. Untuk siswa, tab Magang memuat Cari lowongan dan Lamaran saya; riwayat belajar tersedia dari Beranda melalui Semua materi belajar. Untuk berganti akun, buka Profil → Keluar dari akun.

1. **Masuk sebagai siswa.** Tunjukkan profil Alya (Demo), portofolio dan nilai guru: UI 85, API 55, Git 75.
2. **Buka lowongan Mobile Developer Intern.** Status Belum bisa melamar tampil terlebih dahulu, dengan nilai API 55 dari target 70 dan kekurangan 15 poin. Kecocokan 91,42% tampil sebagai informasi pendukung.
3. **Pilih Pelajari RESTful API Integration.** Buka modul yang sudah tersimpan. Materi ini benar-benar dibuat Gemini saat persiapan; akun dan lowongannya fiktif. Tunjukkan tujuan, materi, mini proyek, tiga soal, hasil dan pembahasan kuis. Nilai kuis tidak menaikkan nilai guru.
4. **Tunjukkan pengajuan mini proyek.** Tombol membuka formulir karya dengan judul/keterampilan terisi. Bila waktu terbatas, gunakan karya pending **Perbaikan Integrasi API (Demo — nilai guru saat presentasi)** yang sudah disiapkan.
5. **Keluar dan masuk sebagai guru.** Dari Beranda pilih **Buka antrean karya** dan buka pengajuan di filter **Menunggu**. Periksa buktinya, pilih **Beri penilaian**, lalu **Setujui karya**. Isi catatan dan nilai **85**, kemudian pilih **Simpan keputusan** dan konfirmasi. Ini adalah penilaian simulasi kelas.
6. **Kembali sebagai siswa.** Buka ulang lowongan utama. Nilai API kini 85 dan kecocokan 100%. Setujui pembagian bukti yang relevan, lalu lamar.
7. **Masuk sebagai industri.** Buka pelamar, profil dan karya yang dibagikan, lalu catat seleksi. Tersedia pula lamaran contoh pada **Frontend Intern (Demo — contoh seleksi)** yang sudah berstatus ditinjau.
8. Jika masih ada waktu, buka **Verifikasi akun** sebagai guru, lalu buka **Raka (Demo Pending)** dari filter **Menunggu**. Periksa identitasnya, pilih **Periksa pengajuan → Setujui pengajuan**, isi catatan, dan konfirmasi penyimpanan. Koordinator juga dapat memakai filter **Siswa** untuk menemukan pengajuan tersebut.

Alternatif demo singkat: buka lamaran **Frontend Intern (Demo — contoh seleksi)** yang berstatus dalam proses untuk menunjukkan status seleksi dan akses industri ke bukti terkait. Lowongan **UI Mobile Intern (Demo — siap melamar)** memiliki judul data contoh lama. Lamaran pada lowongan itu sudah ditarik dan tercatat sebagai sudah dilamar, sehingga gunakan lowongan utama setelah penilaian guru untuk memperagakan pengiriman lamaran baru.

Pemeriksaan emulator sudah menyelesaikan satu latihan dengan nilai 100/100. Latihan boleh diulang saat presentasi; matching tetap 91,42%, nilai API guru tetap 55, karya perbaikan tetap pending, dan lamaran contoh tetap dalam proses.

Tindakan demo tersimpan. Setelah karya disetujui atau lamaran dikirim, data tidak kembali ke awal saat aplikasi ditutup. Urutkan presentasi sesuai kondisi latihan terakhir; jangan menjanjikan tombol “lamar” pada lowongan yang sudah dilamar.

## Batas kesiapan

Persiapan demo dan alur backend diperiksa otomatis; 51 tes backend lulus. Bundling Android dan 18 tes mobile lulus pada Tahap 5. Pemeriksaan langsung pada emulator mencakup login/logout siswa, guru, dan industri; katalog/rincian lowongan; matching dan pembatas syarat wajib; modul tersimpan; pengiriman tiga jawaban serta hasil/pembahasan 100/100; formulir mini proyek dengan judul/keterampilan terisi; antrean serta formulir catatan/nilai guru; daftar pelamar, profil/karya yang dibagikan, dan formulir keputusan industri. Kuis dari emulator dikonfirmasi tersimpan di backend tanpa mengubah matching atau nilai guru.

Pengajuan bukti melalui pemilih berkas native dan penyimpanan keputusan guru/industri belum diulang melalui UI pada pemeriksaan ini, agar skenario awal presentasi tetap tersedia. Logika penyimpanannya sudah diuji otomatis di backend. Ini belum merupakan crosscheck seluruh Tahap 6 atau build APK. Catatan lokal ada pada backend/.local/finetern_demo_class/native-demo-check.json.
