# TaroCat

Web tarot untuk hiburan dan refleksi, dipandu Taro si kucing oranye. Semua berjalan di browser, tanpa akun dan tanpa server. Pertanyaan dan bacaan tidak disimpan, hanya kartu harian yang diingat di perangkat pengguna sampai tengah malam.

## Menjalankan

Perlu Node.js 22 atau lebih baru.

```
npm install
npm run dev
```

Lalu buka http://localhost:3000

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan web di komputer sendiri |
| `npm run build` | Membuat situs jadi di folder `out/`, siap ditaruh di hosting statis |
| `npm test` | Memeriksa data 78 kartu, pengocokan, makna, dan rangkuman |
| `npm run typecheck` | Memeriksa tipe TypeScript |

Kalau situsnya tidak dipasang di akar domain, buat dengan `TAROCAT_PREFIX=./` sebagai environment variable.

## Alur layar

Halaman pembuka putih dengan Taro mengintip → layarnya mengecil jadi kartu, berputar, dan keluar ke atas → menu lima kartu permainan → penjelasan → pilih kartu → bacaan → hasil. Setiap perpindahan layar lewat fungsi `change` di `components/TaroCat.tsx`, jadi layar lama selalu keluar dulu dengan halus.

## Isi folder

- `data/` isi yang bisa diubah tanpa menyentuh kode
  - `cards.json` nama, kata kunci, makna tegak dan terbalik, makna untuk Cinta, jawaban ya/tidak, simbol, dan candaan 78 kartu
  - `spreads.json` permainan dan posisi kartunya
  - `taro.json` dialog dan ekspresi Taro untuk tiap kejadian
  - `reaksi.json` ucapan dan gerakan Taro untuk tiap titik yang disentuh
- `lib/` aturan: pengocokan, makna dan rangkuman, ekspresi, kartu harian, serta gerak panggung
- `components/`, `app/` tampilan
- `public/kartu/` gambar 78 kartu dan punggungnya, `public/adegan/` ruangan dan potongan Taro
- `tests/` pemeriksaan otomatis
- `sumber-gambar.zip` naskah Python dan Node yang melukis kartu, Taro, dan ruangan. Tidak dibutuhkan untuk menjalankan web

## Status

Sudah ada: Satu Kartu, Tiga Kartu, Cinta, Ya atau Tidak, Kartu Harian, reaksi Taro saat disentuh, pustaka kartu, cara main, bagikan hasil.
Berikutnya: Celtic Cross (sepuluh kartu) dan Relationship Spread.
