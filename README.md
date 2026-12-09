# Jalan China — Itinerary Planner

Website itinerary pribadi untuk perjalanan **26 Maret – 3 April 2027**:
Shenzhen → Guangzhou → Foshan → Zhuhai → Zhongshan (9 hari, 58 aktivitas).

Dibuat dengan **React 18 + Vite**. Semua data perjalanan ada di satu file
(`src/data/trip.js`) sehingga mudah diubah tanpa menyentuh logika.

## Fitur

- **Timeline per hari** — jam, durasi, kategori, transport, biaya, dan tips tiap spot.
- **Tandai selesai** per aktivitas + progress harian dan total perjalanan.
- **Catatan harian** — tersimpan otomatis di browser.
- **Itinerary bisa diedit penuh** — ubah jam/judul/kategori/biaya/catatan/koordinat, hapus
  aktivitas, tambah aktivitas baru, dan ubah judul + kota tiap hari. Semua perubahan
  tersimpan otomatis (localStorage) dan bisa dikembalikan lewat Info → *Atur ulang*.
- **Cari & filter** berdasarkan kata kunci, kota, dan kategori.
- **Peta interaktif** (Leaflet + OpenStreetMap/Amap, gratis tanpa API key) dengan pin
  bernomor per hari, garis urutan kunjungan, daftar titik yang bisa diklik, dan
  basemap yang bisa diganti sewaktu-waktu.
- **Rute & transportasi** — 9 segmen lengkap (MRT, kereta G/C/D, DiDi) beserta biaya.
- **Budget** — estimasi vs realisasi, kurs CNY→IDR bisa diubah, grafik per hari.
- **Checklist** persiapan (dokumen, aplikasi, barang, sebelum berangkat) + item sendiri.
- **Info penting** — kereta, cuaca, pembayaran, nomor darurat, data hotel/penerbangan.
- **Ekspor .ics** — impor itinerary ke Google Calendar / Apple Calendar.
- **Cetak / simpan PDF** dengan layout khusus print.
- **Mode gelap** dan tampilan responsif (desktop, tablet, HP).

## Menjalankan di komputer

Butuh Node.js 18+.

```bash
npm install
npm run dev
```

Buka alamat yang muncul (biasanya http://localhost:5173).

## Build untuk hosting

```bash
npm run build
```

Hasilnya **`dist/index.html`** — satu file mandiri (HTML + CSS + JS sudah inline,
tanpa file pendamping). Tinggal upload satu file itu ke hosting apa pun:

- **Netlify**: drag & drop `dist/` ke app.netlify.com/drop
- **Vercel**: `vercel` di folder proyek
- **GitHub Pages**: upload isi `dist/` ke branch `gh-pages`
- **cPanel / hosting biasa**: upload `dist/index.html` ke `public_html`
- **Google Drive / Dropbox**: file juga bisa dibuka langsung tanpa server

Kalau ingin output terpisah (`dist/assets/*.js`, `*.css`) untuk CDN atau
cache yang lebih baik, jalankan:

```bash
npm run build:split
```

## Struktur

```
index.html            # entry Vite
src/
  main.jsx            # mount React
  App.jsx             # layout, tab, state global, localStorage
  styles.css          # seluruh styling (tema terang & gelap)
  data/trip.js        # SEMUA data perjalanan: hari, aktivitas, rute, checklist, budget
  data/coords.js      # koordinat tiap titik (hasil geocoding, 52 titik)
  lib/utils.js        # hook useStored, format tanggal & mata uang
  lib/ics.js          # generator file kalender .ics
  components/
    Icon.jsx          # ikon SVG inline
    Itinerary.jsx     # timeline, filter, catatan, edit hari & aktivitas
    ItemEditor.jsx    # modal edit/tambah/ hapus aktivitas
    MapView.jsx       # peta Leaflet: pin per hari, popup, daftar titik
    Routes.jsx        # daftar rute & transportasi
    Budget.jsx        # rencana vs realisasi
    Checklist.jsx     # checklist persiapan
    Info.jsx          # data perjalanan & info praktis
```

## Mengubah isi itinerary

Buka `src/data/trip.js`:

- `days[]` — daftar hari; tiap hari punya `items[]` (jam, judul, `zh`, `cat`,
  `transport`, `note`, `cost`, `map`, `minutes`).
- `routes[]` — segmen transportasi.
- `checklistGroups[]` — checklist persiapan.
- `budgetPlan[]` — angka anggaran awal.
- `trip` — judul, tanggal, daftar kota, warna kota.

Simpan, lalu `npm run dev` (hot reload) atau build ulang.

## Catatan

- Centang aktivitas, catatan, checklist, dan angka budget **disimpan di
  localStorage browser** — per perangkat, tidak tersinkron ke HP lain.
- Semua harga & jam adalah **estimasi** yang bisa diedit, bukan harga resmi.
  Cek ulang tiket di 12306 / Trip.com sebelum berangkat.
- Peta memakai tile gratis: **Amap** (paling lancar di China, label Mandarin) dan
  **OpenStreetMap**. Tidak butuh API key. Beberapa titik ditandai *titik perkiraan* —
  koreksi lat/lng lewat modal edit kalau pin meleset.
- Tile peta butuh internet. Kalau lambat di China, buka Amap lewat tombol di tiap
  aktivitas.