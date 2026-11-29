-- Modul belajar. Aman dijalankan ulang (memperbarui modul dengan kode yang sama).
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('UMUM-01', 'UMUM', 'Strategi SKD', 1, 'Peta SKD CPNS 2026 dan strategi waktu', '110 soal, 100 menit, nilai minimal tiap subtes, dan cara membagi waktu.', '## Aturan main SKD 2026

Dasar hukumnya Kepmen PANRB Nomor 674 Tahun 2026. SKD dikerjakan dengan sistem CAT BKN.

| Subtes | Soal | Nilai maks | Nilai minimal (formasi umum) |
| --- | --- | --- | --- |
| TWK | 30 | 150 | 65 |
| TIU | 35 | 175 | 80 |
| TKP | 45 | 225 | 166 |
| Total | 110 | 550 | — |

- TWK dan TIU: jawaban benar bernilai 5, salah atau kosong bernilai 0. Tidak ada pengurangan nilai, jadi **jangan pernah mengosongkan jawaban**.
- TKP: setiap pilihan bernilai 1 sampai 5. Tidak ada jawaban yang bernilai 0.
- Kamu harus memenuhi **ketiga** nilai minimal sekaligus. Total nilai yang tinggi tidak bisa menutupi satu subtes yang kurang.
- Memenuhi nilai minimal baru syarat awal. Setelah itu peserta diranking, dan yang lolos ke SKB paling banyak 3 kali jumlah formasi.

## Pembagian waktu 100 menit

1. **TKP dulu (± 25 menit, 45 soal).** Soalnya tidak perlu dihitung dan nilai minimalnya paling tinggi. Kerjakan selagi kepala masih segar.
2. **TWK (± 20 menit, 30 soal).** Kalau tahu jawabannya, langsung pilih. Kalau ragu, tandai lalu pindah.
3. **TIU (± 45 menit, 35 soal).** Kerjakan verbal dan deret dulu, hitungan panjang belakangan.
4. **Sisa ± 10 menit** untuk kembali ke soal yang ditandai ragu, lalu pastikan semua soal sudah terisi.

## Kebiasaan harian yang paling berpengaruh

- Latihan harian 15 soal setiap hari lebih efektif daripada 200 soal sekali seminggu.
- Setiap kali selesai latihan, **baca pembahasan untuk soal yang salah dan soal yang dijawab benar karena menebak**.
- Ikuti try out penuh minimal seminggu sekali agar terbiasa dengan durasi 100 menit.
- Kalau sebuah materi masih di bawah 60%, baca modulnya dulu sebelum latihan lagi.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TWK-01', 'TWK', 'Nasionalisme', 1, 'Nasionalisme', 'Sejarah pergerakan, identitas nasional, dan sikap nasionalis dalam kasus.', '## Konsep inti

Nasionalisme Indonesia adalah **nasionalisme Pancasila**: cinta bangsa sendiri tanpa merendahkan bangsa lain. Lawannya:

- **Chauvinisme**: menganggap bangsa sendiri paling unggul dan merendahkan bangsa lain.
- **Primordialisme/sukuisme**: mengutamakan suku atau daerah sendiri.
- **Kosmopolitanisme**: merasa sebagai warga dunia tanpa ikatan kebangsaan.

## Tanggal dan tokoh yang wajib hafal

| Peristiwa | Waktu | Catatan |
| --- | --- | --- |
| Budi Utomo berdiri | 20 Mei 1908 | Hari Kebangkitan Nasional |
| Sumpah Pemuda | 28 Oktober 1928 | Kongres Pemuda II; Indonesia Raya pertama kali diperdengarkan (W.R. Supratman) |
| Pidato Pancasila Soekarno | 1 Juni 1945 | Sidang BPUPKI, Hari Lahir Pancasila |
| Peristiwa Rengasdengklok | 16 Agustus 1945 | Golongan muda mendesak proklamasi segera |
| Proklamasi | 17 Agustus 1945 | Naskah diketik Sayuti Melik |
| Pertempuran Surabaya | 10 November 1945 | Hari Pahlawan |
| Deklarasi Djuanda | 13 Desember 1957 | Wawasan nusantara, laut pemersatu (Hari Nusantara) |

- Ikrar Sumpah Pemuda: (1) bertumpah darah yang satu, (2) berbangsa yang satu, (3) **menjunjung** bahasa persatuan, bahasa Indonesia.
- Semboyan Ki Hajar Dewantara: *ing ngarsa sung tuladha* (di depan memberi teladan), *ing madya mangun karsa* (di tengah membangun semangat), *tut wuri handayani* (di belakang memberi dorongan).
- Bendera, bahasa, lambang negara, dan lagu kebangsaan diatur dalam **UU No. 24 Tahun 2009**.
- Bulu Garuda Pancasila: sayap 17, ekor 8, pangkal ekor 19, leher 45 (17-8-1945).

## Faktor pendorong nasionalisme

- **Dari dalam negeri:** penderitaan akibat penjajahan, kenangan kejayaan masa lalu (Sriwijaya, Majapahit), lahirnya golongan terpelajar, dan rasa senasib.
- **Dari luar negeri:** kemenangan Jepang atas Rusia (1905), pergerakan nasional di India, Filipina, dan Tiongkok, serta paham-paham baru.

## Cara cepat soal kasus

Pilih jawaban yang **menghargai keberagaman, mendukung produk dan budaya bangsa secara rasional, dan sportif terhadap bangsa lain**. Jawaban yang ekstrem (merendahkan, memaksa, membiarkan) hampir selalu salah.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TWK-02', 'TWK', 'Integritas', 2, 'Integritas dan antikorupsi', 'Nilai antikorupsi, gratifikasi, konflik kepentingan, dan BerAKHLAK.', '## Konsep inti

Integritas adalah keselarasan antara ucapan, keyakinan, dan perbuatan, yang ditunjukkan secara **konsisten**, termasuk ketika tidak diawasi.

## Hafalan penting

- **9 nilai antikorupsi (KPK):** jujur, peduli, mandiri, disiplin, tanggung jawab, kerja keras, sederhana, berani, adil.
- **Nilai dasar ASN BerAKHLAK:** Berorientasi pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif.
- **Gratifikasi** yang berhubungan dengan jabatan wajib dilaporkan ke KPK paling lambat **30 hari kerja** sejak diterima.
- Dasar hukum tipikor: **UU No. 31 Tahun 1999 jo. UU No. 20 Tahun 2001**.
- Pemeriksa pengelolaan keuangan negara menurut UUD 1945: **BPK** (Pasal 23E).
- ASN wajib menjaga **netralitas** dalam politik praktis.

## Pola jawaban soal kasus

1. **Hadiah dari pihak yang dilayani atau rekanan:** tolak dengan sopan. Kalau tidak sempat menolak, laporkan sebagai gratifikasi.
2. **Diminta memanipulasi data atau kuitansi:** tolak dengan santun dan jelaskan aturannya. Kalau terus dipaksa, gunakan saluran pengaduan resmi.
3. **Konflik kepentingan (keluarga atau teman ikut tender):** nyatakan secara terbuka kepada atasan dan jangan ikut menilai.
4. **Kesalahan sendiri:** akui kepada atasan dan segera perbaiki.
5. **Melihat pelanggaran:** laporkan lewat *whistleblowing system* dengan bukti, bukan lewat media sosial.

## Jebakan umum

- "Mengembalikan diam-diam" atau "menyumbangkan hadiahnya" terdengar baik, tetapi bukan jawaban terbaik. Yang benar adalah melaporkan.
- "Menuruti atasan" tidak pernah benar jika perintahnya melanggar aturan.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TWK-03', 'TWK', 'Bela Negara', 3, 'Bela Negara', 'Dasar hukum, nilai dasar, bentuk fisik dan nonfisik, serta ancaman.', '## Dasar hukum

- **Pasal 27 ayat (3) UUD 1945:** setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.
- **Pasal 30 ayat (1):** hak dan kewajiban ikut serta dalam usaha pertahanan dan keamanan negara.
- **Pasal 30 ayat (2):** usaha hankam dilaksanakan melalui **Sishankamrata**, dengan TNI dan Polri sebagai kekuatan utama dan rakyat sebagai kekuatan pendukung.
- **UU No. 23 Tahun 2019** tentang Pengelolaan Sumber Daya Nasional untuk Pertahanan Negara mengatur komponen cadangan.

## Nilai dasar bela negara

1. Cinta tanah air
2. Sadar berbangsa dan bernegara
3. Setia kepada Pancasila sebagai ideologi negara
4. Rela berkorban untuk bangsa dan negara
5. Kemampuan awal bela negara

## Sejarah yang sering ditanyakan

- **Hari Bela Negara: 19 Desember**, memperingati berdirinya PDRI tahun 1948 di Bukittinggi yang dipimpin **Sjafruddin Prawiranegara**.
- **Bandung Lautan Api (24 Maret 1946):** rakyat membakar kota agar tidak bisa dipakai Sekutu dan NICA.

## Bentuk bela negara

| Fisik | Nonfisik |
| --- | --- |
| Latihan militer, komponen cadangan, menghadapi agresi | Bekerja profesional, membayar pajak, menangkal hoaks, menjaga data negara, mencintai produk dalam negeri |

## Ancaman

- **Militer:** agresi, pelanggaran wilayah, blokade, spionase militer.
- **Nonmiliter:** narkoba, hoaks dan disinformasi, kejahatan siber, krisis ekonomi, penyelundupan.

## Pola jawaban kasus

Untuk hoaks, jangan diteruskan, cek ke sumber resmi, lalu bantu luruskan. Kerahasiaan data dan akun tidak boleh dibagikan. Kritik tetap boleh asalkan lewat jalur konstitusional, bukan anarkis.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TWK-04', 'TWK', 'Empat Konsensus Kebangsaan', 4, 'Empat Konsensus Kebangsaan', 'Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika (pengganti istilah "Pilar Negara").', '## Empat konsensus

Pancasila, UUD NRI Tahun 1945, NKRI, dan Bhinneka Tunggal Ika. Mulai 2026 istilah ini menggantikan "Pilar Negara" di kisi-kisi TWK.

## Sejarah perumusan Pancasila

| Waktu | Peristiwa |
| --- | --- |
| 29 Mei–1 Juni 1945 | Sidang I BPUPKI |
| 1 Juni 1945 | Pidato Soekarno, nama "Pancasila" |
| 22 Juni 1945 | Piagam Jakarta oleh Panitia Sembilan |
| 18 Agustus 1945 | PPKI mengesahkan UUD; "tujuh kata" pada sila pertama dihapus demi persatuan |

- Rumusan Pancasila yang sah tercantum dalam **Pembukaan UUD 1945 alinea keempat**.
- Fungsi Pancasila: dasar negara (*philosofische grondslag*) dan pandangan hidup (*weltanschauung*).
- **Ideologi terbuka:** nilai dasarnya tetap, sedangkan nilai instrumental dan praksisnya bisa berkembang.
- Lambang sila: 1 bintang, 2 rantai, 3 pohon beringin, 4 kepala banteng, 5 padi dan kapas.
- Bhinneka Tunggal Ika berasal dari kitab **Sutasoma karya Mpu Tantular**.

## Pasal UUD 1945 favorit soal

| Pasal | Isi |
| --- | --- |
| 1 ayat (1) | Negara kesatuan berbentuk republik |
| 1 ayat (2) | Kedaulatan di tangan rakyat, dilaksanakan menurut UUD |
| 1 ayat (3) | Negara hukum |
| 3 ayat (1) | MPR berwenang mengubah dan menetapkan UUD |
| 7 | Presiden menjabat 5 tahun, dapat dipilih kembali satu kali |
| 27 ayat (3) | Hak dan kewajiban bela negara |
| 29 ayat (2) | Kemerdekaan memeluk agama dan beribadat |
| 31 ayat (4) | Anggaran pendidikan minimal 20% APBN dan APBD |
| 36 | Bahasa negara adalah Bahasa Indonesia |
| 37 ayat (5) | Bentuk NKRI tidak dapat diubah |

- UUD 1945 diamandemen **4 kali** (1999, 2000, 2001, 2002).
- Pembukaan alinea 1: kemerdekaan hak segala bangsa. Alinea 4: tujuan negara dan dasar negara.

## Pola jawaban kasus

Pilih musyawarah untuk mufakat (voting baru dipakai kalau mufakat tidak tercapai). Hormati perbedaan agama tanpa ikut ibadahnya. Tolak separatisme dan salurkan aspirasi lewat dialog dalam kerangka NKRI.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TWK-05', 'TWK', 'Bahasa Indonesia', 5, 'Bahasa Indonesia', 'Kata baku, EYD, kalimat efektif, ide pokok, dan aturan UU 24/2009.', '## Kata baku yang sering keluar

| Baku | Tidak baku |
| --- | --- |
| apotek | apotik |
| risiko | resiko |
| praktik | praktek |
| silakan | silahkan |
| analisis | analisa |
| jadwal | jadual |
| nasihat | nasehat |
| mengubah | merubah |
| sistem | sistim |
| kualitas | kwalitas |

## Ejaan (EYD)

- **di/ke sebagai kata depan dipisah** (di rumah, ke luar negeri). **di- sebagai awalan disambung** (ditulis, disimpan).
- **Bentuk terikat disambung:** antarpulau, pascasarjana, nonformal.
- **Gabungan kata yang mendapat awalan dan akhiran sekaligus ditulis serangkai:** disebarluaskan, dilipatgandakan. Bentuk dasarnya tetap dipisah: kerja sama, sebar luas.
- **Huruf kapital** untuk jabatan yang diikuti nama orang, instansi, atau tempat (Gubernur Jawa Barat).
- **Angka di awal kalimat** ditulis dengan huruf (Lima belas peserta ...).
- **Koma** dipakai sebelum *tetapi, melainkan, sedangkan*.
- Singkatan salam surat: **Yth.** (satu titik).

## Kalimat efektif

Hindari pemborosan kata: *para hadirin-hadirin, naik ke atas, sejak dari, agar supaya, demi untuk*. Pastikan kalimat punya subjek dan predikat yang jelas.

## Konjungsi

- Sebab: karena, sebab
- Akibat: sehingga, maka
- Pertentangan: tetapi, namun, meskipun (konsesif)
- Tujuan: agar, supaya

## Ide pokok

Ide pokok harus mencakup **seluruh** isi paragraf. Pilihan yang hanya menyebut satu detail biasanya jebakan.

## UU No. 24 Tahun 2009

- Pasal 32: bahasa Indonesia wajib digunakan dalam forum nasional dan forum internasional yang diadakan di Indonesia.
- Pasal 33: bahasa Indonesia wajib digunakan dalam komunikasi resmi di lingkungan kerja pemerintah dan swasta.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-01', 'TIU', 'Silogisme', 1, 'Silogisme dan logika proposisi', 'Modus ponens, modus tollens, silogisme berantai, ingkaran, dan kesetaraan.', '## Tiga pola wajib

| Pola | Premis | Simpulan |
| --- | --- | --- |
| Modus ponens | p → q; p | q |
| Modus tollens | p → q; bukan q | bukan p |
| Silogisme | p → q; q → r | p → r |

**Tidak sah:** p → q; q, lalu disimpulkan p (menegaskan konsekuen). Juga tidak sah: p → q; bukan p, lalu disimpulkan bukan q.

## Kuantor

- Semua A adalah B; x adalah A → x adalah B.
- Semua A adalah B; sebagian C adalah A → sebagian C adalah B.
- Tidak ada A yang B; semua C adalah A → tidak ada C yang B.
- **Sebagian + sebagian → tidak dapat disimpulkan.**

## Ingkaran (negasi)

| Pernyataan | Ingkaran |
| --- | --- |
| Semua A adalah B | Ada A yang tidak B |
| Ada A yang B | Semua A tidak B |
| p dan q | bukan p atau bukan q |
| p atau q | bukan p dan bukan q |
| Jika p maka q | p dan bukan q |

## Kesetaraan

p → q setara dengan **bukan q → bukan p** (kontraposisi), dan juga setara dengan **bukan p atau q**. Invers (bukan p → bukan q) dan konvers (q → p) **tidak setara**, dan keduanya sering dijadikan jebakan.

## Cara cepat

Ubah kalimat menjadi simbol dalam 5 detik, cocokkan dengan pola di tabel, lalu buang pilihan yang memakai kata "mungkin" bila simpulannya pasti.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-02', 'TIU', 'Penalaran induktif', 2, 'Penalaran induktif (materi baru 2026)', 'Menarik kesimpulan umum dari beberapa fakta, memperkuat, dan memperlemah.', '## Apa bedanya dengan deduktif?

Deduktif berangkat dari aturan umum menuju kasus khusus, sehingga simpulannya **pasti**. Induktif berangkat dari beberapa fakta menuju pola umum, sehingga simpulannya **kemungkinan besar** benar.

## Tipe soal

1. **Generalisasi:** beberapa contoh menjadi pola umum. Jawaban terbaik memakai kata *cenderung, umumnya, kemungkinan*.
2. **Sebab-akibat:** ada perubahan dan ada kelompok pembanding, maka faktor pembedanya kemungkinan penyebabnya.
3. **Prediksi:** pola beberapa tahun dipakai untuk memprediksi tahun ini, jadi pilih yang konsisten dengan pola tersebut.
4. **Memperkuat dan memperlemah:**
    - Memperkuat = sampel lebih besar atau ada kelompok pembanding.
    - Memperlemah = ada penyebab lain, sampel bias, atau ada contoh yang berlawanan.
5. **Kesalahan penalaran:** generalisasi tergesa-gesa (contoh terlalu sedikit dijadikan "semua").

## Cara cepat

- Buang pilihan yang memakai kata **pasti, semua, selalu, tidak pernah** karena biasanya terlalu kuat.
- Buang pilihan yang membahas hal di luar data.
- Kalau sampelnya kecil, pilih simpulan yang paling hati-hati.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-03', 'TIU', 'Analitis', 3, 'Penalaran analitis', 'Soal posisi duduk, urutan, jadwal, dan syarat pemilihan.', '## Langkah standar (maks. 75 detik)

1. Gambar kotak posisi atau tabel kecil di kertas buram.
2. **Isi dulu syarat yang pasti** (ujung kiri, hari Jumat, posisi pertama).
3. Lalu isi syarat relatif (tepat di sebelah, sebelum, sesudah).
4. Terakhir isi syarat negatif (tidak di ujung, tidak bersebelahan).
5. Kalau masih ada dua kemungkinan, cek apakah pertanyaannya meminta yang **pasti benar** atau yang **mungkin benar**.

## Tipe soal

- **Urutan (lebih tinggi/tua):** tulis berderet dengan tanda >.
- **Posisi duduk melingkar:** ingat posisi kiri-kanan dari sudut pandang orang yang duduk.
- **Pemilihan tim dengan syarat:** "jika A maka B" berarti A tidak mungkin dipilih tanpa B.
- **"Hanya A yang boleh B":** siapa pun yang melakukan B pasti A.

## Jebakan

Jangan menambah asumsi yang tidak tertulis. Kalau data memang tidak cukup, jawaban "tidak dapat ditentukan" adalah jawaban yang sah.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-04', 'TIU', 'Berhitung', 4, 'Berhitung cepat', 'Pecahan, persen, akar, pangkat, dan trik perkalian.', '## Hafalan wajib

| Pecahan | Desimal/Persen |
| --- | --- |
| 1/2 | 50% |
| 1/4 | 25% |
| 3/4 | 75% |
| 1/5 | 20% |
| 1/8 | 12,5% |
| 3/8 | 37,5% |
| 5/8 | 62,5% |
| 1/3 | 33,33% |

- Kuadrat 11 sampai 25, dan pangkat 2⁵ = 32, 3⁴ = 81, 4³ = 64.
- Akar bilangan kuadrat: √1.296 = 36, √625 = 25, √1.024 = 32.

## Trik

- **a × 25** = a × 100 : 4.
- **a × 99** = a × 100 − a, dan **998 × 25** = 25.000 − 50.
- **(n − 1)(n + 1) = n² − 1**, contohnya 17 × 19 = 18² − 1 = 323.
- **Pembagian desimal:** kalikan kedua bilangan dengan 10 atau 100 agar desimalnya hilang.
- **a% dari b = b% dari a.**
- **Cek angka satuan** untuk membuang pilihan dengan cepat.

## Strategi

Perkirakan dulu (misalnya hasilnya sekitar 200-an), lalu buang pilihan yang jauh dari perkiraan itu. Kalau soalnya berupa pecahan campuran, ubah ke desimal.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-05', 'TIU', 'Deret', 5, 'Deret angka dan huruf', 'Pola selisih, kali, bertingkat, selang-seling, dan huruf.', '## Urutan pengecekan (≤ 40 detik)

1. **Selisih tetap** (+4, +4, ...)? Itu deret aritmetika.
2. **Rasio tetap** (×3, ×3)? Itu deret geometri.
3. **Selisih bertingkat** (+2, +4, +6, ...)? Hitung selisih dari selisihnya.
4. **Bilangan khusus:** kuadrat (1, 4, 9, ...), kubik, prima, Fibonacci (jumlah dua suku sebelumnya), faktorial (×2, ×3, ×4, ...).
5. **Selang-seling:** pisahkan suku ganjil dan suku genap menjadi dua deret.
6. **Operasi bergantian:** +6, −3, +6, −3, ...

## Deret huruf

Ubah huruf ke angka: A = 1, B = 2, ..., Z = 26. Hafalkan patokan **E = 5, J = 10, O = 15, T = 20, Y = 25**.

## Jebakan

Perhatikan suku yang ditanya: suku berikutnya, atau dua suku berikutnya. Pada deret selang-seling, tentukan dulu apakah suku berikutnya termasuk kelompok ganjil atau genap.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-06', 'TIU', 'Perbandingan kuantitatif', 6, 'Perbandingan kuantitatif', 'Membandingkan nilai P dan Q dengan cepat.', '## Pilihan jawaban standar

A. P > Q, B. P < Q, C. P = Q, D. hubungan tidak dapat ditentukan (kadang ada pilihan E seperti 2P = Q).

## Kapan jawabannya D?

- Ada **kuadrat**: x² = 49 berarti x bisa 7 atau −7.
- Ada **pertidaksamaan dengan ≥ atau ≤**: nilainya bisa sama atau lebih.
- Variabel tidak dibatasi (bisa positif, negatif, atau nol).

## Trik

- Tidak perlu menghitung sampai tuntas, cukup sampai terlihat mana yang lebih besar.
- Pecahan dibandingkan dengan perkalian silang.
- √50 dibanding 7: kuadratkan keduanya, 50 dibanding 49.
- π = 22/7 dengan r = 3,5 memberi luas lingkaran 38,5.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-07', 'TIU', 'Soal cerita', 7, 'Soal cerita', 'Diskon, untung-rugi, kecepatan, pekerjaan, usia, rata-rata, himpunan.', '## Rumus inti

| Topik | Rumus cepat |
| --- | --- |
| Diskon bertingkat | Harga × (1 − d1) × (1 − d2) |
| Untung % | (jual − beli) / **beli** × 100% |
| Kecepatan | Waktu = jarak / kecepatan |
| Kerja bersama | Waktu = (a × b) / (a + b) |
| Perbandingan pekerja | Pekerja × hari = tetap |
| Rata-rata gabungan | Total baru − total lama = nilai yang masuk |
| Himpunan | n(A ∪ B) = n(A) + n(B) − n(A ∩ B) |
| Bunga tunggal | Modal × bunga per tahun × (bulan/12) |

## Strategi uji pilihan

Untuk soal usia atau soal bilangan, **masukkan pilihan jawaban ke soal**. Cara ini sering lebih cepat daripada menyusun persamaan. Mulailah dari pilihan yang berada di tengah.

## Jebakan

- Diskon 20% + 10% tidak sama dengan diskon 30%.
- Persentase untung dihitung dari harga beli.
- Satuan waktu: 80 menit adalah 1 jam 20 menit, bukan 1,2 jam.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-08', 'TIU', 'Serial', 8, 'Figural: serial gambar', 'Pola rotasi, penambahan, perpindahan posisi, dan pengulangan.', '## Cek berurutan

1. **Rotasi:** 45°, 90°, atau 180°, searah atau berlawanan jarum jam.
2. **Jumlah unsur:** bertambah atau berkurang (titik, garis, sisi).
3. **Perpindahan posisi:** unsur berputar di sudut-sudut kotak.
4. **Arsiran/warna:** bergantian atau bertambah.
5. **Pola berulang:** cari periode (misalnya setiap 3 gambar).

## Trik

Lacak **satu unsur saja** (misalnya satu titik hitam) di sepanjang deret. Setelah polanya ketemu, cek unsur kedua. Kalau ada dua unsur yang bergerak dengan aturan berbeda, pilihan yang benar harus memenuhi keduanya.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-09', 'TIU', 'Analogi figural', 9, 'Figural: analogi gambar', 'Hubungan gambar A ke B diterapkan ke C.', '## Hubungan yang sering dipakai

- Rotasi (90°, 180°)
- Pencerminan kiri-kanan atau atas-bawah
- Warna dibalik (kosong menjadi hitam)
- Jumlah unsur atau sisi dikali dua
- Unsur dalam dan luar bertukar posisi

## Jebakan pencerminan

Bangun yang simetris (segitiga sama kaki tegak, persegi) **tidak berubah** bila dicerminkan pada sumbu simetrinya. Jangan langsung memilih gambar yang terbalik.

## Cara cepat

Ucapkan hubungannya dalam satu kalimat ("diputar 180 derajat"), terapkan ke gambar C, lalu cari pilihan yang sama persis.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TIU-10', 'TIU', 'Penalaran matriks', 10, 'Figural: penalaran matriks (materi baru 2026)', 'Kisi 3×3: aturan baris dan kolom.', '## Aturan yang paling sering muncul

1. **Latin square:** tiap baris dan kolom memuat setiap bentuk tepat satu kali.
2. **Operasi:** kolom 3 = kolom 1 + kolom 2 (penjumlahan, perkalian, atau gabungan gambar).
3. **Superposisi XOR:** unsur yang muncul di kedua gambar hilang, unsur lainnya digabung.
4. **Progresi:** jumlah unsur atau sisi bertambah tetap ke kanan atau ke bawah.
5. **Diagonal:** pola mengikuti diagonal.

## Langkah (≤ 60 detik)

1. Cek **baris** 1 dan 2 dulu, lalu cari aturan yang berlaku di keduanya.
2. Kalau tidak ketemu, cek **kolom**.
3. Terapkan aturan itu pada baris 3, lalu verifikasi dengan kolom.

## Catatan

Di ujian asli, soal matriks berupa gambar. Di aplikasi ini sebagian soal memakai versi teks (simbol dan angka) dengan logika yang sama.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TKP-01', 'TKP', 'Pelayanan Publik', 1, 'TKP: Pelayanan Publik', 'Melayani warga dengan cepat, ramah, adil, dan sesuai prosedur.', '## Prinsip skor 5

- **Tuntaskan layanan**, jangan menunda atau melempar ke pihak lain.
- **Adil:** tidak mendahulukan kenalan dan tidak menerima imbalan.
- **Proaktif:** membantu kelompok rentan (lansia, disabilitas) tanpa menunggu diminta.
- **Komunikatif:** menjelaskan kendala dan memberi kepastian waktu.
- **Perbaikan berkelanjutan:** kritik dan keluhan ditindaklanjuti menjadi perbaikan.

## Pola skor rendah

Menolak, menyuruh pulang, membalas dengan marah, mendahulukan kenalan, dan menerima uang.

## Contoh pola

Warga marah karena lambat → skor 5: dengarkan, minta maaf, jelaskan kendala, beri perkiraan waktu. Skor 4: minta maaf dan percepat layanan. Skor 1: membalas dengan nada tinggi.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TKP-02', 'TKP', 'Jejaring Kerja', 2, 'TKP: Jejaring Kerja', 'Membangun, menjaga, dan memanfaatkan relasi kerja untuk tujuan organisasi.', '## Prinsip skor 5

- **Inisiatif berkomunikasi langsung** dengan mitra, bukan langsung mengadu ke atasan.
- **Sinergi:** program yang tumpang tindih disatukan, bukan dijadikan ajang bersaing.
- **Kesepakatan yang jelas:** jadwal, peran, dan pembagian tugas.
- **Berbagi:** ilmu dari seminar atau pelatihan dibagikan ke tim.
- Tetap **dalam batas aturan**: membantu kenalan sesuai kewenangan.

## Pola skor rendah

Menunggu, menyalahkan di depan umum, memaksakan pendapat, dan meminta data lewat jalur tidak resmi.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TKP-03', 'TKP', 'Sosial Budaya', 3, 'TKP: Sosial Budaya', 'Hidup dan bekerja di lingkungan yang majemuk.', '## Prinsip skor 5

- **Mempelajari dan menghormati** adat dan budaya setempat.
- **Menegur dengan bijak** lelucon atau istilah yang menyinggung SARA.
- **Memfasilitasi dialog** bersama tokoh masyarakat ketika ada konflik.
- **Toleransi aktif** (hadir, membantu kepanitiaan) tanpa mengikuti ritual ibadah agama lain.
- **Kesetaraan:** memberi kesempatan yang sama kepada perempuan dan penyandang disabilitas.

## Pola skor rendah

Ikut menertawakan, menjauh, memihak kelompok sendiri, dan memaksakan kebiasaan sendiri.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TKP-04', 'TKP', 'Adaptasi terhadap Perkembangan TIK', 4, 'TKP: Adaptasi terhadap Perkembangan TIK', 'Aspek baru (sebelumnya "Teknologi Informasi"): cepat belajar teknologi dan aman digital.', '## Prinsip skor 5

- **Cepat belajar mandiri** dan langsung praktik, lalu membantu rekan yang kesulitan.
- **Keamanan digital:** jangan mengklik tautan mencurigakan, laporkan ke IT, pakai kata sandi kuat, hindari akses sistem kantor lewat Wi-Fi publik.
- **Verifikasi informasi** sebelum menyebarkan atau berkomentar.
- **Inovasi yang sesuai aturan:** usulkan otomatisasi dan uji dulu sebelum dipakai.
- **AI sebagai alat bantu:** periksa kebenaran hasilnya dan jangan memasukkan data rahasia.
- **Inklusif:** teknologi baru disertai pendampingan untuk pengguna yang kesulitan.

## Pola skor rendah

Menolak teknologi, menyebarkan hoaks, memanfaatkan celah sistem, dan membocorkan data.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TKP-05', 'TKP', 'Profesionalisme', 5, 'TKP: Profesionalisme', 'Bertanggung jawab, disiplin, dan terus mengembangkan diri.', '## Prinsip skor 5

- **Prioritas dan koordinasi:** saat tugas bertumpuk, susun prioritas dan komunikasikan dengan atasan.
- **Terbuka pada kritik:** terima, tanyakan detailnya, lalu perbaiki.
- **Jujur atas kesalahan:** segera akui dan kirim revisi.
- **Usulan disertai data**, tetapi tetap loyal pada keputusan akhir.
- **Tidak mencampur urusan pribadi** dengan kedinasan; jam kerja hanya untuk tugas kedinasan.
- **Pengembangan diri** yang relevan dan realistis.

## Pola skor rendah

Mengeluh, menolak, protes keras, asal-asalan, dan menyalahkan keadaan.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
insert into public.modules (kode, subtes, materi, urutan, judul, ringkas, konten) values ('TKP-06', 'TKP', 'Anti Radikalisme', 6, 'TKP: Anti Radikalisme', 'Menolak paham kekerasan dan intoleransi dengan cara yang tepat.', '## Prinsip skor 5

Gabungan dari tiga tindakan:

1. **Tidak ikut atau tidak menyebarkan** konten maupun ajakan radikal.
2. **Merangkul dan memberi pemahaman** kepada teman atau rekan secara bijak.
3. **Melapor** ke atasan, aparat, atau kanal aduan resmi bila mengarah ke kekerasan, pendanaan, atau perekrutan.

## Nuansa skor

- "Menolak" saja biasanya bernilai 4, sedangkan "menolak tegas + melapor" bernilai 5.
- "Langsung lapor polisi" tanpa pendekatan sering bernilai 3 karena terlalu cepat dan belum merangkul.
- Menjauhi atau mengucilkan bernilai rendah karena justru bisa mendorong orang itu makin ekstrem.

## Sikap beragama moderat

Taat beragama sambil menghormati keyakinan orang lain, menolak kekerasan atas nama apa pun, dan menyampaikan kritik terhadap pemerintah lewat jalur konstitusional.')
  on conflict (kode) do update set subtes=excluded.subtes, materi=excluded.materi, urutan=excluded.urutan, judul=excluded.judul, ringkas=excluded.ringkas, konten=excluded.konten;
