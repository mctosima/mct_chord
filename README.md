<div align="center">

# MCT Chord

**Situs chord milik Anda sendiri.**

Pasang gratis di GitHub Pages, isi dengan lagu Anda, lalu transpose, gulir otomatis, putar videonya, dan unduh PDF.

### [Lihat demo](https://mctosima.github.io/mct_chord/) · [Pasang punya Anda](#pasang-punya-anda) · [Fitur](#fitur)

[![Deploy](https://github.com/mctosima/mct_chord/actions/workflows/deploy.yml/badge.svg)](https://github.com/mctosima/mct_chord/actions/workflows/deploy.yml)
[![Lisensi MIT](https://img.shields.io/badge/lisensi-MIT-9fe870)](LICENSE)

<a href="https://mctosima.github.io/mct_chord/"><img src="src/assets/screenshots/landing.webp" alt="Halaman depan MCT Chord dengan contoh transpose interaktif" width="860"></a>

</div>

## Kenapa memakai ini

- **Nada mengikuti Anda.** Satu ketukan menaikkan atau menurunkan semua akor setengah nada, termasuk akor seperti `Bb/F` dan `C7sus4`.
- **Tangan tetap di alat musik.** Lembar chord bergulir sendiri dan layar dijaga tetap menyala di browser yang mendukungnya.
- **Mudah dibagikan.** Kirim tautan dengan nada yang sudah dipilih, atau unduh PDF A4.
- **Sepenuhnya milik Anda.** Satu lagu adalah satu file teks di repositori Anda. Tidak ada server, database, atau biaya bulanan.

## Tampilan

| Transpose di layar lebar | Gulir otomatis di ponsel |
|:---:|:---:|
| <img src="src/assets/screenshots/transpose.webp" alt="Halaman lagu setelah dinaikkan dua setengah nada" width="560"> | <img src="src/assets/screenshots/ponsel.webp" alt="Halaman lagu di ponsel saat gulir otomatis berjalan" width="210"> |
| **Video mengapung** | **Hasil PDF** |
| <img src="src/assets/screenshots/video-apung.webp" alt="Video YouTube kecil mengapung di pojok halaman lagu" width="560"> | <img src="src/assets/screenshots/pdf.webp" alt="PDF A4 berisi chord yang sudah ditranspose" width="210"> |

<img src="src/assets/screenshots/daftar-lagu.webp" alt="Daftar lagu dengan pencarian dan filter nada dasar" width="860">

## Fitur

| Fitur | Penjelasan |
|---|---|
| Transpose | Naik atau turun sampai 11 setengah nada. Kres atau mol dipilih sesuai nada dasar baru. |
| Tautan dengan nada | Nada pilihan tersimpan di alamat, misalnya [`?t=2`](https://mctosima.github.io/mct_chord/songs/badai-telah-berlalu/?t=2) untuk naik dua setengah nada. |
| Gulir otomatis | Kecepatan 1 sampai 10 (pengaturnya tampil di layar lebar). Berhenti saat Anda menggeser layar. |
| Ukuran huruf | 12 sampai 28 px, diingat oleh browser. |
| Video YouTube | Bisa diapungkan di pojok layar atau disembunyikan. |
| Unduh PDF | A4, memakai nada yang sedang tampil, dibuat langsung di browser. |
| Cari dan saring | Menurut judul, artis, atau nada dasar, dengan pilihan urutan. |
| Info lagu | Nada dasar, capo, tempo, birama, dan durasi. |
| Pemeriksa lagu | Kesalahan penulisan akor atau data lagu ditemukan sebelum situs terbit. |

## Halaman

| Halaman | Isi |
|---|---|
| [`/`](https://mctosima.github.io/mct_chord/) | Landing page dengan contoh transpose yang bisa dicoba |
| [`/songs/`](https://mctosima.github.io/mct_chord/songs/) | Semua lagu, pencarian, dan filter |
| [`/songs/<nama-lagu>/`](https://mctosima.github.io/mct_chord/songs/badai-telah-berlalu/) | Lembar chord dengan semua alat bantu |

## Pasang punya Anda

Situs di atas hanya demo. Anda memasang salinan sendiri, dengan nama, alamat, dan lagu sendiri. Yang dibutuhkan hanya akun GitHub gratis. Pilih salah satu cara.

### Cara 1: dibantu AI

Salin perintah ini ke asisten AI yang bisa menjalankan perintah di komputer Anda, misalnya Claude Code, Codex, atau Cursor. AI akan menyiapkan, memasang, dan menerbitkan situsnya, lalu bertanya bila perlu keputusan Anda.

```text
Bantu saya memasang situs chord lagu milik saya sendiri dari https://github.com/mctosima/mct_chord, sampai tayang di GitHub Pages. Saya bukan orang teknis: kerjakan sendiri semua yang bisa, dan jelaskan singkat bila perlu tindakan saya.

1. Baca README repositori itu dulu. Lalu tanyakan kepada saya: nama situs, nama repositori (huruf kecil, tanpa spasi), dan apakah lagu contoh dipertahankan atau dihapus.
2. Periksa git, Node.js 22.12 atau lebih baru, dan GitHub CLI (gh). Bila ada yang kurang, minta izin saya lalu pasang. Bila gh belum login, jalankan "gh auth login" dan pandu saya menyelesaikannya di browser.
3. Clone repositorinya ke folder baru dengan nama pilihan saya, lalu ganti nama remote "origin" menjadi "upstream".
4. Ubah src/site.config.ts: isi name, logoBadge, dan logoText sesuai nama situs saya, lalu set home ke 'songs'. Alamat situs terbaca otomatis, jadi astro.config.mjs tidak perlu diubah.
5. Bila saya memilih menghapus lagu contoh, hapus file di src/content/songs kecuali _TEMPLATE.md, lalu buat satu lagu pertama bersama saya memakai template itu.
6. Jalankan npm ci, npm run lint:songs, npm test, dan npm run build. Perbaiki bila ada yang gagal. Tampilkan hasilnya di komputer saya dengan npm run dev.
7. Setelah saya setuju, commit, buat repositori publik di akun saya dengan gh, jadikan "origin", lalu push branch main.
8. Aktifkan GitHub Pages dengan sumber GitHub Actions: gh api -X POST repos/PEMILIK/REPO/pages -f build_type=workflow. Setelah itu jalankan workflow deploy.yml dan tunggu sampai berhasil.
9. Buka situsnya, pastikan daftar lagu dan satu halaman lagu tampil, lalu beri saya alamatnya dan cara menambah lagu berikutnya.

Jangan menimpa repositori yang sudah ada, dan jangan memakai layanan berbayar.
```

### Cara 2: pasang sendiri lewat browser

Tidak perlu terminal atau memasang program.

1. [Fork repositori ini](https://github.com/mctosima/mct_chord/fork) dan beri nama, misalnya `chord-budi`. Nama itu menjadi alamat situs Anda.
2. Di fork Anda, buka tab **Actions** dan aktifkan workflow.
3. Buka **Settings → Pages**, lalu pilih **GitHub Actions** pada bagian **Source**.
4. Buka `src/site.config.ts`, klik ikon pensil, lalu ubah nama situs. Ganti `home` menjadi `'songs'` supaya halaman depan langsung menampilkan daftar lagu. Simpan (commit) ke `main`.
5. Tunggu proses di tab **Actions** selesai. Situs Anda tayang di `https://<username>.github.io/<nama-repo>/`.

Alamat situs terbaca otomatis dari nama repositori. Untuk domain sendiri atau hosting lain, isi variabel `SITE_URL` dan `BASE_PATH` saat build.

### Cara 3: lewat terminal

Perlu Node.js 22.12 atau lebih baru. Ganti alamat clone dengan fork Anda.

```bash
git clone https://github.com/<username>/<nama-repo>.git
cd <nama-repo>
npm ci
npm run dev
```

Buka `http://localhost:4321/mct_chord/`. Setelah puas, commit dan push ke `main`. Langkah 2 dan 3 pada cara sebelumnya tetap diperlukan sekali di awal.

| Perintah | Kegunaan |
|---|---|
| `npm run lint:songs` | Memeriksa penulisan semua lagu |
| `npm test` | Menjalankan tes |
| `npm run check` | Memeriksa tipe TypeScript dan Astro |
| `npm run build` | Membuat situs jadi di `dist/` |

## Menambah lagu

Salin `src/content/songs/_TEMPLATE.md` menjadi file baru di folder yang sama. Nama file menjadi alamat halaman.

```markdown
---
title: Lagu Contoh
artist: Nama Anda
key: "G"
capo: 0
tempo: 72
time: "4/4"
youtube: "https://www.youtube.com/watch?v=..."
---

[Verse]
G           D/F#
Petik pelan senar pertama
Em7         Cmaj7
Cari nada yang terasa pas
```

- `title`, `artist`, dan `key` wajib diisi. Sisanya opsional.
- Posisi akor mengikuti spasi, jadi tulis akor tepat di atas suku katanya.
- Bungkus catatan permainan dengan kurung, misalnya `(Drum Fill)`, supaya tidak dibaca sebagai lirik.
- Pengguna VS Code bisa mengetik `song`, `verse`, `chorus`, atau `bridge` untuk memunculkan kerangka.

## Ikut membantu

Menemukan chord yang salah atau ingin mengusulkan lagu? [Buka issue](https://github.com/mctosima/mct_chord/issues) atau kirim pull request. Jalankan `npm run lint:songs` dan `npm test` lebih dulu.

## Lisensi

Kode memakai [lisensi MIT](LICENSE). Lagu dan lirik tidak termasuk: hak ciptanya tetap milik pencipta dan penerbit masing-masing, jadi pastikan Anda berhak menayangkan lagu di situs Anda.

Dibuat dengan [Astro](https://astro.build), TypeScript, dan [jsPDF](https://github.com/parallax/jsPDF).
