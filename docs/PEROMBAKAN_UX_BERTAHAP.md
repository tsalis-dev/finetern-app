# Perombakan UI/UX bertahap Finetern

Diperbarui 5 Desember 2026. Putaran terbaru merapikan profil portofolio siswa dan menambah ringkasan pelamar untuk industri. Tahap 6 menunggu perintah eksplisit pemilik.

## Dasar riset dan cara mengadaptasi

Pemilik menyerahkan pemilihan referensi kepada pengembang. Tidak perlu menunggu satu template yang dipilih pemilik. Referensi dipakai untuk memahami hierarki informasi dan tindakan, kemudian disesuaikan dengan tugas siswa SMK di Finetern.

- [Mobbin — katalog mobile](https://mobbin.com/explore/mobile): dipakai sebagai tempat mengamati pola layar. Pratinjau publik tersedia; tidak menganggap seluruh alur aplikasi sudah diteliti hanya dari satu pratinjau.
- [Mobbin — Nextdoor iOS Profile Setup](https://mobbin.com/explore/screens/a1a199f9-9429-41f0-bc64-ff228b62f44e): pratinjau yang dibaca dan dilihat menampilkan tindakan profil sebagai baris berlabel jelas, misalnya unggah foto dan perbarui informasi kontak. Adaptasi untuk Finetern: pengelolaan profil harus berupa tindakan yang mudah ditemukan dan benar-benar berfungsi. Tidak menyalin tampilan, hadiah, atau proses bisnis Nextdoor.
- [NN/g — 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): status sistem perlu terlihat, tindakan mudah dikenali, pengguna mempunyai jalan keluar, kesalahan penting dicegah, dan informasi yang bersaing dikurangi. Adaptasi: status lamaran tampil sebelum rincian penilaian, penarikan tidak tersembunyi setelah bukti karya, dan konfirmasi menjelaskan akibatnya.
- [Indeed — Managing Applied Jobs](https://www.indeed.com/help/job-seekers/articles/4412589551757-my-jobs-managing-applied-jobs?co=US&hl=en): status dan pengelolaan lamaran ditempatkan dalam area lamaran; detail dan penarikan mempunyai jalur yang jelas. Adaptasi: Lamaran saya menjadi tempat memantau sekaligus mengelola lamaran. Aturan bisnis Indeed tidak diterapkan ke Finetern.

Kesimpulan desain di bawah adalah keputusan adaptasi Finetern berdasarkan referensi dan pemeriksaan kode, bukan klaim bahwa referensi tersebut mempunyai alur identik.

## Pedoman peletakan elemen

1. Awal halaman menjawab: ini halaman apa, status saya bagaimana, dan apa yang bisa saya lakukan sekarang. Judul, konteks, status, lalu tindakan ditempatkan dalam urutan itu.
2. Satu tugas utama per halaman. Informasi pendukung dikelompokkan menurut pertanyaan pengguna, bukan menurut urutan kolom database.
3. Baris berpemisah tipis untuk kumpulan item setara. Permukaan berwarna hanya untuk informasi yang perlu penekanan, misalnya catatan seleksi. Jangan membungkus setiap paragraf dengan kartu besar.
4. Rincian panjang bisa dibuka dari judul dan ringkasan yang bermakna. Tindakan utama dan status tidak disembunyikan dalam lipatan. Akses bukti untuk industri tetap mudah dibuka sebelum keputusan seleksi.
5. Label berupa kata kerja dan objek: Tarik lamaran, Ajukan karya, Buka bukti berkas. Hindari ikon tanpa label untuk tindakan penting.
6. Sertakan keadaan memuat, kosong, gagal, berhasil, akses tidak tersedia, dan perubahan data oleh pihak lain. Jangan menampilkan nol sebagai fakta ketika data belum dimuat.
7. Burgundy `#842D3E`, latar ivory `#FAF8F5`, logo F, ikon SVG, serta navbar mengambang tetap menjadi identitas Finetern. Warna bukan satu-satunya penanda status. Target sentuh minimal 44, dukung teks yang membesar dan pembaca layar.
8. Tombol hanya ditampilkan bila mempunyai alur nyata. Jangan menambahkan edit, unggah foto, atau notifikasi dekoratif tanpa API, penyimpanan, izin, dan umpan balik yang sesuai.

## Peta tugas dan tujuan halaman siswa

Tabel ini memetakan kode yang telah diperiksa. Kolom tindak lanjut adalah pekerjaan terbuka; tidak berarti seluruh halaman telah dirombak atau seluruh perilaku telah diuji ulang di perangkat.

| Halaman | Tujuan dan informasi yang didahulukan | Tindakan dan perpindahan | Keadaan penting / tindak lanjut |
| --- | --- | --- | --- |
| Perkenalan | Memahami manfaat Finetern secara singkat | Masuk → pilih peran; Buat akun → pendaftaran | Pertahankan jalur terpisah, animasi mengikuti Reduce motion. Tidak dirombak pada putaran lamaran. |
| Pilih peran / login | Mengetahui sedang masuk sebagai Siswa, Guru, atau Industri | Pilih/ganti peran, login, daftar | Salah peran, sandi salah, jaringan gagal. Role server tetap diperiksa; tidak cukup mengganti label layar. |
| Pendaftaran / status verifikasi | Memahami siapa yang memverifikasi akun dan apa yang masih perlu diperbaiki | Kirim pendaftaran, baca catatan, revisi bila diizinkan | Pending/needs_revision/rejected berbeda. Form revisi akun bukan pengganti edit profil sehari-hari. |
| Beranda siswa | Menemukan satu langkah berikutnya dari aktivitas tersimpan | Buka catatan perbaikan, lanjutkan materi dengan latihan yang belum lulus, ajukan karya pertama, atau cari lowongan. Pintasan membuka daftar karya, lamaran, dan materi. | Prioritas mengikuti data yang tersedia. Saat sebagian data gagal dimuat, tampilkan tindakan yang masih tersedia dan cara mencoba lagi. |
| Magang — Cari lowongan | Menemukan posisi dan membandingkan status, lokasi, tenggat, serta kecocokan | Cari posisi, industri, atau lokasi. Hapus kata kunci untuk kembali ke semua lowongan. | Hasil kosong menyediakan cara kembali ke daftar. Status kuota penuh, pernah dilamar, dan syarat belum terpenuhi memiliki label berbeda. |
| Detail lowongan | Memahami pekerjaan, persyaratan, dan tindakan yang tersedia | Baca informasi inti, buka rincian keterampilan, lalu lanjut belajar, melamar dengan persetujuan, atau lihat riwayat lamaran. | Form persetujuan muncul setelah memilih Lamar lowongan dan dimulai tanpa centang. Server memeriksa ambang 80%, nilai minimum wajib, tenggat, kuota, dan versi saat mengirim. |
| Magang — Lamaran saya | Menemukan lamaran dan mengenali statusnya | Filter status, buka rincian untuk membaca catatan atau menarik lamaran | Putaran pertama menambah petunjuk pengelolaan. Pagination, refresh, filter, dan mode guru/industri tetap ada. |
| Detail lamaran | Menjawab “statusnya apa dan apa yang bisa saya lakukan?” | Tarik lamaran aktif dengan konfirmasi; buka kecocokan, profil/bukti, dan riwayat sesuai kebutuhan | **Putaran pertama diterapkan.** Status → penarikan → catatan → rincian. Status final/legacy menjelaskan batas tindakan. Tidak menghapus bukti, profil, snapshot, atau riwayat dari alur. |
| Karya — proyek / keterampilan | Memisahkan pengajuan bukti dari hasil penilaian keterampilan | Ajukan karya, saring karya berdasarkan status, lalu buka hasil penilaian atau catatan guru. | Filter berlaku pada seluruh daftar di server sebelum paginasi. Tab Keterampilan menampilkan nilai dari karya yang disetujui guru. |
| Form / detail karya | Mengirim bukti untuk satu keterampilan dan menindaklanjuti catatan guru | Baca catatan dan status, buka riwayat, ajukan foto/PDF/tautan, atau perbaiki karya yang masih dapat diubah. | Draf meminta konfirmasi sebelum dibuang. Penggantian berkas mempertahankan bukti pada versi sebelumnya. Penghapusan karya yang sudah dikirim memerlukan keputusan produk tentang bukti dan riwayat. |
| Materi belajar / tujuan belajar | Memilih atau melanjutkan materi untuk kekurangan keterampilan pada lowongan | Pilih lowongan, lihat target, buat atau buka materi, dan akses riwayat. | Status pembuatan, kuota, dan ketersediaan tampil dekat tindakan. Membuka riwayat hanya membaca data tersimpan. |
| Detail materi / latihan / mini proyek | Belajar, memeriksa pemahaman, dan menyiapkan bukti karya | Buka tiga bagian langsung dari modul. Jawab soal satu per satu, lihat nilai dan pembahasan, atau ajukan mini proyek ke Karya. | Pilihan jawaban bertahan saat berpindah bagian. Kuis mencatat progres belajar. Guru menilai keterampilan berdasarkan bukti karya. |
| Profil | Melihat informasi pribadi dan status identitas | Edit profil untuk biodata dan foto. Buka status verifikasi untuk informasi pemeriksaan akun. | Foto opsional, dengan inisial sebagai pengganti. Nama, NISN, sekolah, jurusan, kelas dan email bisa dibaca. |

## Putaran pertama — Lamaran saya dan detail lamaran

Masalah yang ditemukan pada kode: penarikan sebenarnya telah tersedia di backend dan mobile, tetapi tombol berada setelah seluruh kecocokan, profil, dan bukti karya. Pada lamaran yang sudah ditarik, tindakan memang tidak tersedia lagi. Kedua keadaan ini sebelumnya kurang membantu pengguna memahami apa yang terjadi.

Perubahan:

- Daftar memberi petunjuk “Lihat detail atau tarik lamaran” hanya bila server mengirim `can_withdraw`. Lamaran lainnya mengarahkan ke rincian dan riwayat.
- Detail mendahulukan identitas lowongan, status dengan penjelasan singkat, tanggal, dan tombol Tarik lamaran. Catatan seleksi berada sebelum rincian pendukung. Teks catatan yang panjang tidak menempatkan tombol penarikan di bawahnya.
- Kecocokan, profil/bukti, serta riwayat menjadi bagian yang bisa dibuka. Ringkasan tetap terbaca saat tertutup. Keterampilan, bukti berkas/tautan, dan riwayat tidak dihapus. Profil yang ditampilkan adalah snapshot lamaran.
- Riwayat menampilkan aktivitas terbaru terlebih dahulu. Tidak mengubah urutan atau isi event di database.
- Pada status Ditarik, pesan penarikan tidak diulang sebagai kartu besar. Catatan lengkap tetap tersedia dalam riwayat; ringkasan penghentian berbagi ada di atas dan penjelasan privasi lengkap ada di bagian profil/bukti.
- Untuk industri/guru, kecocokan dan profil/bukti terbuka dari awal; tindakan seleksi industri dan batas akses tetap mengikuti API. Sekolah tidak mendapat akses berkas privat melalui perubahan tampilan.
- Konfirmasi penarikan menjelaskan penghentian berbagi, pelepasan kuota bila sudah diterima, dan tidak bisa melamar ulang. Batal tidak mengirim permintaan.
- Permintaan ganda dicegah selama operasi berlangsung. Respons dari kunjungan lama tidak menimpa kunjungan yang lebih baru.
- Setelah server menyimpan keputusan/penarikan, kontrol lama disingkirkan sebelum pemuatan ulang. Jika jaringan gagal saat pemuatan ulang, tampilkan status yang sudah dikonfirmasi beserta pesan kegagalan membaca rincian; tombol retry hanya membaca ulang.

Aturan yang dipertahankan: `can_withdraw`, `can_review`, dan `can_view_evidence` berasal dari server; versi ikut dikirim untuk mencegah perubahan berdasarkan data kedaluwarsa. Penarikan lamaran accepted tetap didukung. Satu siswa belum bisa melamar ulang pada lowongan yang sama setelah penarikan; ini perilaku produk/backend yang sudah ada, bukan pembatasan baru dari desain. Evaluasi kebijakan melamar ulang memerlukan pekerjaan terpisah.

## Urutan berikutnya

1. **Profil siswa sudah diterapkan.** Tab Profil mendahulukan identitas singkat dan tombol Edit profil. Biodata dan data terverifikasi memiliki bagian sendiri. Siswa aktif dapat mengubah biodata, memilih atau mengganti foto, dan menghapus foto. Foto JPG/PNG maksimal 2 MB tersimpan privat. Form menampilkan pratinjau, umpan balik simpan, dan konfirmasi saat meninggalkan perubahan. Foto juga tampil pada pintasan profil di Beranda. Lihat [migrasi database](../database/README.md).
2. **Beranda siswa sudah diperbarui.** Satu tindakan utama mengikuti prioritas perbaikan karya, materi siap baca dengan latihan yang belum lulus, pengajuan karya pertama, lalu cari lowongan. Akses cepat membuka Karya saya, Lamaran saya di dalam Magang, serta riwayat Materi belajar. Keterampilan yang dinilai guru muncul sebagai ringkasan di bawahnya.
3. **Lowongan, Karya siswa, dan Materi belajar sudah diperbarui.** Riwayat belajar lebih singkat, target lowongan dan pilihan membuat atau membuka materi tampil berdekatan, dan modul terbagi menjadi Materi, Latihan, serta Mini proyek.
4. **Guru dan industri:** Beranda guru, antrean karya, penilaian, verifikasi akun, dan pemantauan lamaran siswa sudah diperbarui. Berikutnya periksa alur industri.
5. **Pengaturan dan fitur pendukung:** kerjakan setelah perbaikan alur utama selesai, sesuai arahan pemilik. Rincian fungsi dan prioritasnya dibahas pada putaran Pengaturan.

Setiap putaran: baca alur/kode → tulis tujuan dan kondisi halaman → implementasikan lingkup kecil → pemeriksaan sesuai perubahan → commit dan push `develop`. Pengujian siklus penuh serta APK tetap ditunda.

## Validasi putaran pertama

- 38 tes mobile lulus, termasuk sepuluh regresi baru untuk versi penarikan, klik ganda, kegagalan pemuatan ulang setelah sukses, retry, kegagalan awal, respons kedaluwarsa lintas kunjungan, posisi tombol, konfirmasi/Batal, izin server, serta buka/tutup rincian dan kelengkapan catatan penarikan.
- Sembilan tes backend lamaran lulus pada database uji terpisah, mencakup kuota, penarikan, penghentian akses bukti, persetujuan, dan batas peran. Data demo tidak direset.
- Export Android/Hermes berhasil, 1050 modul. Ini pemeriksaan bundling UI; tidak menghasilkan APK dan tidak memulai Tahap 6.
- Emulator Android: pintasan Beranda → Lamaran saya, label pengelolaan, detail status Ditarik, buka/tutup kecocokan dan profil/bukti, riwayat terbaru/awal, serta pemuatan ulang diperiksa. Kedua lamaran demo sudah berstatus Ditarik saat pemeriksaan; tidak membuat atau menarik lamaran demo baru. Tampilan tindakan aktif dan konfirmasi/Batal diperiksa dengan tes komponen, dan akibat penarikan diperiksa oleh tes backend terisolasi, bukan pengiriman penarikan dari emulator.
- Pemeriksaan putaran pertama belum mencakup pengujian langsung iOS atau alur penuh semua peran. Tombol seleksi serta pembatasan peran diperiksa pada tes komponen dan backend.

## Validasi profil siswa

- 39 tes mobile dan 52 tes backend lulus. Tes mencakup pembatasan akses foto, validasi unggahan, penggantian dan penghapusan foto, serta pemuatan profil setelah menyimpan.
- Pemeriksaan emulator mencakup membuka Profil dari tab, memilih dan memotong foto, menyimpan foto serta biodata, menampilkan hasil simpan saat formulir dibuka lagi, dan mengonfirmasi perubahan yang belum disimpan. Foto dan biodata uji dihapus setelah pemeriksaan.
- Migrasi database demo berjalan setelah backup berhasil dipulihkan dan diperiksa. Pengujian profil ini memakai emulator Android.

## Validasi Beranda siswa

- 42 tes mobile lulus. Tes prioritas mencakup karya yang perlu diperbaiki, materi yang siap dengan latihan yang belum lulus, portofolio kosong, dan data yang tidak tersedia.
- Di emulator Android, tombol Cari lowongan dan pintasan Lamaran saya, Karya saya, Keterampilan, serta Materi belajar membuka tujuan yang sesuai. Karya saya kembali ke daftar karya setelah sebelumnya membuka Keterampilan.

## Validasi pencarian dan detail lowongan

- 44 tes mobile lulus. Tes memeriksa prioritas status lowongan, termasuk kuota dan tenggat, serta pengiriman lamaran setelah persetujuan dan konfirmasi.
- Pada emulator Android, pencarian tanpa hasil, penghapusan pencarian, buka dan tutup rincian persyaratan, pintasan ke keterampilan yang kurang, serta riwayat lamaran berstatus Ditarik berjalan dengan data demo. Pengiriman lamaran diuji pada tes komponen dengan respons API simulasi.

## Validasi Karya siswa

- 46 tes mobile, 9 tes backend Karya, dan bundling Android lulus. Tes backend memakai database uji terpisah untuk memeriksa filter status, akses bukti, versi pengajuan, perbaikan, dan keputusan guru.
- Pada emulator Android, filter Menunggu dan Perlu perbaikan, riwayat versi, pemilihan dan pembatalan foto, serta pilihan mempertahankan atau membuang isian berjalan dengan akun demo. Pengiriman dan penilaian karya diuji di database uji.

## Validasi Materi belajar

- 47 tes mobile dan bundling Android lulus. Tes modul mencakup hasil tersimpan, jawaban yang tetap ada saat berpindah bagian, pengulangan pengiriman setelah gangguan jaringan, dan hasil yang tampil setelah penyimpanan dikonfirmasi.
- Pada emulator Android, siswa demo membuka materi tersimpan, melihat hasil terakhir, mengulang latihan hingga soal kedua, dan membuka formulir Karya dari Mini proyek dengan judul dan keterampilan terisi. Jawaban tetap ada setelah kembali ke latihan. Penyimpanan hasil baru diuji dengan respons API simulasi. Pemeriksaan emulator menggunakan materi demo yang sudah ada.

## Validasi pemeriksaan karya guru

- 50 tes mobile, 9 tes backend portofolio, dan bundling Android lulus. Tes komponen mencakup perpindahan antara bukti dan penilaian, catatan yang tetap terisi, nilai hanya saat menyetujui, pengiriman ganda, konflik versi karya, serta akses siswa ke formulir pengajuan. Tes backend memakai database uji terpisah untuk memeriksa keputusan, riwayat bukti, dan nilai keterampilan.
- Pada emulator Android dengan akun koordinator demo, pintasan Beranda membuka kembali filter Menunggu setelah melihat karya Disetujui. Karya demo menampilkan bukti sebelum penilaian. Kolom nilai muncul saat memilih Setujui dan tersembunyi saat memilih Minta perbaikan. Setelah konfirmasi dibatalkan, karya tetap ada di antrean Menunggu.

## Validasi verifikasi akun sekolah

- 52 tes mobile, 12 tes backend autentikasi dan verifikasi, serta bundling Android lulus. Tes mencakup batas akses masing-masing peran, filter Siswa dan Guru, konflik ketika pengajuan diperbarui, pengiriman keputusan ganda, serta akses pengaju ke formulir perbaikannya.
- Pada emulator Android dengan akun koordinator demo, filter Siswa menampilkan pengajuan Raka beserta kelasnya, dan filter Guru menampilkan Pak Bima saat status Disetujui. Pengajuan yang selesai tampil dengan status dan catatan pemeriksa. Dialog Minta perbaikan menampilkan nama dan dampak keputusan. Pengajuan Raka tetap Menunggu setelah dialog dibatalkan, dan pintasan Beranda mengembalikan antrean ke Menunggu dan Semua. Penyimpanan diuji pada database uji.

## Validasi pemantauan lamaran siswa

- 52 tes mobile dan bundling Android lulus. Di emulator dengan akun koordinator demo, filter Menunggu menampilkan keadaan kosong, filter Ditarik menampilkan dua lamaran, dan riwayat terbuka dari rincian. Pilihan filter bertahan saat kembali ke daftar. Tampilan daftar juga diperiksa dengan ukuran teks Android 130%.

## Penerapan desain ke seluruh layar mobile

- Beranda, daftar, detail, formulir, autentikasi, dan profil memakai skala tipografi, kartu, kontrol, serta tombol yang sama. Materi belajar memakai jarak baris lebih lega untuk bacaan panjang. Rincian penerapan ada di [panduan desain visual](DESAIN_VISUAL_BURGUNDY.md).
- 52 tes mobile dan bundling Android lulus. Pemeriksaan emulator memakai akun demo dan materi yang sudah tersimpan. Katalog siswa sedang kosong, sehingga tampilan daftar berisi dan rincian lowongan diperiksa melalui akun industri.

## Aktivitas

- Siswa menerima hasil pemeriksaan karya, seleksi lamaran, dan verifikasi akun. Guru menerima pengajuan karya dan verifikasi di sekolahnya serta pembaruan lamaran siswa. Industri menerima pengajuan dan penarikan lamaran untuk lowongannya, serta hasil verifikasi institusinya.
- Lonceng menampilkan tanda bila ada aktivitas belum dibaca. Beranda dan halaman aktivitas terbaru memeriksa pembaruan setiap 20 detik saat aktif, serta saat dibuka kembali. Mengetuk aktivitas menyimpan status baca dan membuka rincian.
- API `GET /activity` memakai kursor untuk halaman berikutnya. `GET /activity/unread` membaca status tanda lonceng. `PATCH /activity/:source/:id/read` menyimpan tanda baca per akun. Daftar hanya memuat judul dan status. Catatan pemeriksaan serta bukti dibuka lewat halaman rincian dan izin yang sudah ada.
- 56 tes backend dan 55 tes mobile lulus, termasuk alur pengajuan siswa, pemeriksaan guru, keputusan industri, tanda baca per akun, dan batas akses antar sekolah serta industri. Bundling Android lulus. API demo mengembalikan aktivitas untuk akun ketiga peran. Pengujian pengiriman keputusan dijalankan pada database uji terpisah.

## Pengaturan

- Pengaturan dibuka dari Profil atau layar Status verifikasi. Konfirmasi kata sandi baru dilakukan setelah aplikasi memeriksa format dan server memeriksa sandi saat ini. Setelah tersimpan, versi sesi naik dan semua perangkat perlu masuk kembali.
- Tanda belum dibaca di lonceng dapat diaktifkan atau dinonaktifkan per akun. Riwayat dan status baca tersedia melalui Aktivitas. Bagian Privasi menjelaskan akses data dan menyediakan pintasan ke lamaran bagi akun yang sudah terverifikasi.
- 58 tes backend, 57 tes mobile, dan bundling Android lulus. Tes basis data terpisah mencakup penggantian sandi ketiga peran, percobaan perubahan bersamaan, penolakan token lama, hingga penyimpanan preferensi tanpa mengubah riwayat Aktivitas. Di emulator, sakelar siswa menyimpan kedua keadaan ke server dan formulir menampilkan pesan saat sandi lama kosong. Pintasan privasi dari profil industri membuka tab Pelamar.

## Pusat Bantuan

- Pusat Bantuan dibuka dari Pengaturan atau Status verifikasi. Bantuan masuk menyediakan panduan untuk pengguna sebelum masuk. Pencarian mencakup judul, isi jawaban, dan kata kunci yang tersimpan di aplikasi.
- Topik mengikuti peran siswa, guru, atau industri. Pintasan membuka layar yang sudah tersedia, termasuk Magang, antrean karya, dan Pelamar. Akun yang sedang diperiksa dapat memakai pintasan terkait akun, seperti Status verifikasi dan Aktivitas.
- 61 tes mobile dan bundling Android lulus. Di emulator, Bantuan masuk tampil sebelum login. Pencarian siswa menemukan topik kecocokan dan membuka tab Magang. Pintasan guru membuka antrean Bukti karya dengan filter Menunggu, sedangkan pintasan industri membuka tab Pelamar.
- Di emulator, akun yang menunggu bisa membaca jawaban tanpa pintasan ke alur yang masih terkunci. Tombol Hapus pencarian memulihkan daftar setelah hasil kosong dan pintasan verifikasi kembali ke halaman Status verifikasi.

## Simpan lowongan

- Siswa dapat menyimpan atau menghapus simpanan dari daftar lowongan dan halaman rincian. Magang → Disimpan menampilkan simpanan terbaru lebih dulu. Tab ini mengikuti status lowongan yang diperbarui oleh industri, termasuk penutupan dan tenggat.
- `GET /vacancies/saved` menampilkan simpanan akun siswa yang aktif dan terverifikasi. `PUT` dan `DELETE /vacancies/:id/bookmark` menyimpan atau menghapus penanda pribadi. Tindakan ini berada di luar alur melamar dan persetujuan berbagi profil.
- 63 tes mobile, 59 tes backend, dan bundling Android lulus. Pada API demo schema v9, penyimpanan tetap terbaca setelah login ulang dan penanda pengujian sudah dihapus. Emulator menampilkan tab dan ikon simpan. Expo yang sedang berjalan masih terhubung ke backend lama, sehingga penyimpanan diuji melalui API demo terpisah dan tes komponen.

## Profil portofolio dan ringkasan pelamar

- Profil siswa menyorot foto dan identitas, keahlian terverifikasi, dan hingga tiga karya yang sudah dinilai guru. Kartu mengarah ke detail karya. Siswa bisa membuka semua karya dan mengubah biodata atau foto dari profil.
- Dari Pelamar atau rincian lamaran, industri dapat membuka ringkasan profil saat melamar dan bukti yang relevan dengan lowongan selama izin berbagi masih aktif. Halaman dimuat kembali dari API lamaran ketika dibuka. Tautan serta berkas tetap terkait dengan karya yang dibagikan melalui lamaran itu.
- 66 tes mobile, 59 tes backend, dan bundling Android lulus. Di emulator Android, siswa dapat membuka rincian karya, tab Karya, dan Edit profil. Dari daftar Pelamar, industri membuka ringkasan yang memuat identitas serta karya terkait. Pada skenario uji terpisah, penarikan lamaran menghilangkan pintasan profil dari daftar industri.
