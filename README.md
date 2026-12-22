# SusunPotong

Hitung jumlah batang untuk satu daftar potongan kayu dengan memperhitungkan lebar mata gergaji, lalu unduh urutan potongnya.

[Unduh ZIP](https://github.com/Mavianza/susunpotong/archive/refs/heads/main.zip). Ekstrak, buka `index.html`, lalu klik **Coba Contoh**.

![Layar SusunPotong menampilkan enam potongan yang muat dalam dua batang](docs/hasil.webp)

[Cuplikan alur penggunaan](docs/alur.gif)

## Masalah dan cakupan

- **Bukti setempat.** Sari dkk. (2026) mendokumentasikan sisa potongan kayu dari kegiatan mebel dan kerajinan di Desa Sesela, Gunung Sari, Lombok Barat. Pengabdian mereka mengolah sebagian sisa menjadi tempat pensil. Cakupannya adalah kegiatan setempat. [Jurnal Karya Pengabdian, Vol. 8 No. 1](https://jkp.unram.ac.id/index.php/JKP/article/download/243/239#page=1)
- **Bukti metode.** Ogunranti dan Oluleye (2016) memformulasikan penataan potongan satu dimensi pada studi industri pengolahan kayu. Penelitian itu membahas penentuan pola dengan model optimasi. SusunPotong memakai algoritme terpisah dan membatasi ukuran kasus. [Journal of Industrial Engineering and Management](https://doi.org/10.3926/jiem.1653)
- **Asumsi aplikasi.** Bengkel atau mahasiswa perlu menyusun potongan baru untuk satu jenis stok sebelum mengambil bahan. Aplikasi membantu tahap perencanaan tersebut dan menampilkan sisa yang dapat dipilah. Kelayakan pada pengrajin Sesela belum diuji dan ukuran contoh dibuat sintetis.

## Cara pakai

1. Setelah membuka `index.html`, klik **Coba Contoh**. Enam komponen sintetis muat dalam **2 batang × 1.000 mm** dengan lebar mata gergaji 3 mm. Susun cepat memakai 3 batang. Peta menampilkan 1.982 mm komponen, 18 mm jatah gergaji, dan sisa 0 mm.
2. Untuk memakai ukuran sendiri, isi panjang satu batang dan lebar mata gergaji dalam mm. Isi daftar dengan satu baris per nama, misalnya `Penguat;400;2` untuk dua komponen 400 mm. Klik **Susun potongan**.
3. Buka rincian masing-masing batang. Segmen menunjukkan urutan dan panjang potongan. **Unduh CSV** menyimpan urutan, titik awal, panjang, jatah gergaji, sisa batang, batas bawah, dan status pembuktian minimum.

Aplikasi berjalan lokal melalui browser modern tanpa server, npm, maupun akun. Salin daftar kebutuhan ke berkas teks bila ingin menggunakannya kembali.

## Jaminan dan keputusan teknis

- Setiap potongan dimasukkan tepat satu kali. Pada setiap batang, panjang komponen ditambah jatah gergaji dan sisa selalu sama dengan panjang awal. Ukuran dimodelkan sebagai mm bulat. Satu jatah lebar gergaji dibebankan **pada tiap potong**, termasuk yang terakhir. Ini dapat lebih konservatif daripada proses kerja yang mengizinkan memakai ujung dengan perlakuan berbeda.
- *First-fit decreasing* menyediakan rencana layak. Batas bawah berasal dari total kebutuhan panjang dan jumlah potongan yang masing-masing melebihi setengah batang. Pencarian eksak mencoba jumlah batang dari batas bawah, melewati cabang yang setara dan mengingat keadaan yang tak berisi solusi. UI memberi label **minimum terbukti** setelah jumlah batang layak mencapai batas bawah yang sudah dibuktikan.
- Jika pencarian mencapai 80.000 simpul, rencana layak dan rentang minimum tetap ditampilkan dengan status **belum terbukti** di CSV. Urutan pemilihan deterministik. Input salah mempertahankan rencana terakhir, termasuk isi CSV.
- Batas v1 adalah 24 potongan, stok identik 10–20.000 mm, dan satu lebar gergaji 0–30 mm. Model mengoptimalkan jumlah batang. Arah serat, cacat kayu, variasi jenis bahan, toleransi, dan persediaan sisa campuran berada di luar model. Sesuaikan panjang stok yang dimasukkan dengan bagian yang benar-benar siap dipakai.

## Struktur dan tes

| Berkas | Peran |
| --- | --- |
| `src/core.mjs` | Validasi input, susun awal, pembuktian minimum, ekspor CSV |
| `src/app.mjs` | Input, peta batang, status, dan unduhan |
| `build.mjs` | Menggabungkan aset menjadi `index.html` yang berdiri sendiri |
| `tests/` | Tes matematika, oracle enumerasi, dan integrasi browser |

```sh
npm run build
npm test
python -m pip install -r requirements-test.txt
python -m playwright install chromium
python tests/browser.py
```

Tujuh tes inti lulus, termasuk pembanding enumerasi independen pada 160 kasus kecil dan pemulihan saat batas pencarian dicapai. Lima skenario Chromium lulus dari ZIP bersih, mencakup hasil contoh, penggunaan keyboard, input sendiri, neraca panjang CSV, dan penolakan ukuran yang tidak muat dengan ekspor sebelumnya identik per byte. Tangkapan layar 1366 × 768 diperiksa. Tata letak 390 px juga diperiksa oleh tes. Edge dan Safari belum diuji terpisah.

## Kalau proyek ini dilanjutkan

| Tahap | Pengguna dan fitur bernilai | Bagian yang dapat dipakai ulang | Asumsi yang perlu diuji |
| --- | --- | --- | --- |
| 1 | Bengkel kecil. Tambah daftar stok sisa dengan panjang berbeda agar bisa dipakai ulang pada pekerjaan berikutnya. | Validasi, susunan kandidat, neraca panjang, dan peta batang | Sisa layak cukup sering diukur dan tersedia saat perencanaan. |
| 2 | Pengajar praktik produksi. Impor daftar kasus dan bandingkan target jumlah batang dengan panjang sisa yang dapat dimanfaatkan. | Solver, deskripsi batas bawah, dan CSV | Peserta perlu membandingkan tujuan yang berbeda pada soal yang sama. |
