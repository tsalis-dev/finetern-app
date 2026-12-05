# Arah visual Finetern

Pembaruan 5 Desember 2026: pola dari Lamaran Siswa diterapkan ke seluruh aplikasi mobile. Panel burgundy menonjolkan fokus atau ringkasan halaman. Daftar menggunakan kartu putih dengan garis batas tipis dan sudut konsisten. Informasi yang terkait dikelompokkan dalam satu kartu, termasuk pintasan Beranda dan data profil. Materi belajar tetap disusun seperti artikel. Warna burgundy, logo Finetern, dan navbar mengambang tetap menjadi identitas aplikasi.

## Referensi

- [Things](https://culturedcode.com/things/features/): pengelompokan baris dan hierarki tugas tanpa kartu besar berulang.
- [Linear Mobile](https://linear.app/mobile): daftar ringkas dengan status yang mudah dipindai.
- [Readwise Reader](https://readwise.io/read): isi belajar yang mengalir seperti artikel.

Referensi sebelumnya, [Task Management](https://www.figma.com/community/file/1143575071825582037/task-management-to-do-list-app) dan [Ajheryuk](https://www.figma.com/community/file/905336452129780441/ajheryuk-live-education-mobile-apps), menjadi dasar versi kartu pada 4 November. Arah terbaru menggantikan susunan kartu tersebut. Referensi dinilai dari pratinjau publik; gambar, font, dan komponen template pihak ketiga tidak disalin. Ikon memakai SVG Finetern yang sudah tersedia, tanpa dependensi baru.

## Aturan visual

| Elemen | Pemakaian |
| --- | --- |
| Burgundy `#842D3E` | Tombol, garis fokus belajar, pilihan aktif, dan penekanan |
| Putih tulang `#FAF8F5` | Latar aplikasi |
| Putih `#FFFFFF` | Kolom pencarian, kontrol kuis, dan navbar |
| Rose `#F8EDF0` | Permukaan pendamping untuk belajar dan navigasi |
| Krem `#F0E3CF` | Karya dan mini proyek |
| Teks `#30262A`, pendukung `#665C60`, keterangan `#786D71` | Hierarki informasi tanpa bergantung pada warna saja |

Tipografi memakai font bawaan perangkat dengan ukuran 30 untuk judul pembuka atau sapaan, 24 untuk judul layar, 20 dan 16 untuk subjudul, 14 untuk isi dan kontrol, serta 12 untuk keterangan. Untuk teks materi yang panjang, ukuran 16 dan jarak antarbaris 26 membantu keterbacaan. Kartu beradius 20 dp dan panel utama 24 dp. Kontrol formulir memakai radius 16 dp, sedangkan filter status berbentuk pil dengan isian rose dan batas burgundy pada pilihan aktif. Ikon memakai garis yang konsisten. Navigasi tetap empat tab mengambang, dan kontrol utama memiliki target sentuh minimal 44 dp.

## Penerapan pada daftar dan alur utama

- **Beranda:** langkah berikutnya atau hitungan utama ditempatkan di panel burgundy. Pintasan dan keterampilan dikelompokkan dalam kartu. Ringkasan karya dan materi berasal dari API. “Lihat semua” langsung membuka tab Keterampilan, dan pintasan karya membuka Karya saya.
- **Magang:** Cari lowongan/Lamaran saya tetap tersedia. Pencarian, paginasi, tarik untuk memuat ulang, dan pembatalan hasil permintaan lama dipertahankan. Baris lowongan memuat industri, posisi, lokasi/sistem kerja, uang saku, status, matching, dan tenggat. Status mengikuti `can_apply` server; skor 91,42% tetap bisa berstatus syarat belum terpenuhi. Cabang industri menampilkan kuota tanpa mengakses matching siswa.
- **Karya:** kartu berisi ikon, judul, keterampilan, status, dan nilai. Catatan panjang tersedia di detail. Tab Keterampilan menampilkan nilai guru dan jumlah bukti yang disetujui. Antrean guru menampilkan nama dan kelas siswa serta filter status.
- **Lamaran:** panel ringkasan menampilkan hitungan setelah dimuat. Kartu memuat status, posisi, industri, dan tanggal. Daftar guru mendahulukan nama dan kelas siswa. Catatan seleksi serta riwayat dibuka di detail. Akses identitas tetap mengikuti API.
- **Detail Materi:** header dan bagian isi mengalir tanpa latar kartu; teks isi 15/26; konteks lowongan dipisah garis tipis. Mini proyek tetap mendapat penekanan krem, sementara pilihan kuis memakai kontrol berbingkai dan state radio. Tujuan, isi, pembahasan, estimasi waktu serta jumlah bagian/soal tetap dari API. Tidak ada progres membaca yang dibuat-buat. Kuis tetap formatif; pengajuan bukti membuka formulir dengan judul proyek dan keterampilan yang sesuai.

- **Akun dan formulir:** pemilihan peran dan login memakai panel merek. Pendaftaran, pengajuan karya, dan pengisian lowongan mengelompokkan isian terkait. Profil dan rincian verifikasi menampilkan identitas dan status dalam bagian masing-masing.

Aturan tampilan dibagikan melalui `typography` dan `surfaces` di `mobile/src/utils/theme.js`. Sumber data, aturan matching, persetujuan berbagi, validasi guru, dan endpoint Gemini mengikuti implementasi yang sudah ada.

## Lamaran siswa untuk guru

Layar ini mengadaptasi [referensi Figma Community dari pemilik](https://www.figma.com/design/fNS2YbS48CV27J3i2rLrk9/Task-management---to-do-list-app--Community-?node-id=1-87). Satu panel burgundy menampilkan hitungan setelah API memuat data. Filter status memakai tombol pil dan tetap bisa digeser. Kartu putih bersudut bulat mendahulukan nama serta kelas siswa, diikuti posisi, industri, status, dan tanggal. Ukuran 24/16/14/12 dp membedakan ringkasan, judul kartu, informasi pendukung, dan keterangan dengan font bawaan perangkat. Catatan, kecocokan, dan riwayat tersedia di rincian lamaran.

## Pemeriksaan

Jalankan `npm test` dan bundling Android dari folder mobile. Pemeriksaan native memakai akun sintetis/database demo yang sudah ada; jangan menjalankan ulang seed, mengirim keputusan guru, atau membuat panggilan Gemini berbayar hanya untuk memeriksa visual. Screenshot pengembangan disimpan lokal dan tidak di-commit. iOS dan perangkat Android fisik masih perlu pemeriksaan tersendiri.

Hasil sesi 4 November: 21 tes mobile serta bundling Android/Hermes lulus (1.045 modul, bundle HBC 2,5 MB). Beranda, pencarian lowongan, tab lamaran, detail materi, pemilihan jawaban radio, dan perpindahan mini proyek ke formulir dengan judul/keterampilan yang sesuai diperiksa pada emulator Android. Jawaban kuis dan formulir karya tidak dikirim pada pemeriksaan ini. Tampilan menggunakan data demo yang sudah tersimpan; tidak ada permintaan Gemini baru.

Hasil sesi 5 November (susunan tanpa kartu besar): 24 tes mobile dan export Android/Hermes final lulus (1.047 modul, HBC 2,5 MB). Pemeriksaan emulator mencakup Beranda dan pintasan ke Karya/Keterampilan, judul daftar panjang, status syarat wajib pada skor 91,42%, akses catatan karya/seleksi di detail, filter lamaran termasuk status terakhir yang digeser mendatar, materi tersimpan, formulir mini proyek, dan state radio kuis. Antrean guru diperiksa untuk identitas siswa, filter disetujui, serta nilai guru. Daftar industri diperiksa untuk kuota lowongan dan identitas pelamar aktif; profil lamaran yang sudah ditarik tetap tidak tersedia. Tidak ada kuis, karya, keputusan guru/industri, atau permintaan Gemini baru dikirim. Screenshot serta catatan pemeriksaan disimpan pada folder demo lokal yang diabaikan Git. Build APK, iOS, perangkat fisik, dan pembaca layar belum diuji pada sesi ini.
