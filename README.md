# Jalan China — Itinerary Planner

Website itinerary pribadi untuk perjalanan **26 Maret – 3 April 2027**:
Shenzhen → Guangzhou → Foshan → Zhuhai → Zhongshan (9 hari, 62 aktivitas).

Dibuat dengan **React 18 + Vite**. Semua data perjalanan ada di satu file
(`src/data/trip.js`) sehingga mudah diubah tanpa menyentuh logika.

## Penyesuaian 26–27 Maret (versi ini)

- **26 Mar (Jumat) — hari tiba dari Kuala Lumpur.** Penerbangan **MH 522**
  (KL → SZX, berangkat 25 Mar 20.10, tiba 26 Mar 00.15 +1) didahului istirahat
  di bandara, lalu **MRT Line 11 → Line 9** (±1 j 8 mnt) ke **Silver Spring
  Hotel 银泉酒店** (Room 101, Building 11, Bagualing Industrial Zone, No. 4 Bagua
  1st Road, Futian, 518029; check-in resmi 12.00). Setelah tidur ±2 jam dan
  siap-siap/makeup ±2 jam, jalan sore: Dongmen → Upper Hills → Shuiwei →
  COCO Park (makan malam 很久以前) → packing.
- **27 Mar (Sabtu) — sehari penuh Shenzhen, menyisir timur → barat.**
  09.30 INTOWN (Futian) → 11.15 The MixC Luohu → 13.30 MixC World Nanshan →
  16.00 9037 Shennan Blvd (foto) → 18.00 Happy Harbour Bao’an →
  19.30 Sea World Shekou → 20.30 makan malam Fanlou 樊楼.
- Semua hari lain (28 Mar – 3 Apr) tidak diubah.
- Segmen rute #1 di tab **Rute** sudah diganti sesuai jalur MRT 11 → 9 ke hotel.

## Fitur

- **Timeline per hari** — jam, durasi, kategori, transport, biaya, dan tips tiap spot.
- **Tandai selesai** per aktivitas + progress harian dan total perjalanan.
- **Catatan harian** — tersimpan otomatis di browser.
- **Itinerary bisa diedit penuh** — ubah jam/judul/kategori/biaya/catatan/koordinat/foto, hapus
  aktivitas, tambah aktivitas baru, tambah hari, dan ubah tanggal/judul/kota tiap hari. Semua perubahan
  tersimpan otomatis (localStorage) dan bisa dikembalikan lewat Info → *Atur ulang*.
- **Sinkronisasi dua perangkat (Supabase + PIN bersama)** — dua perangkat memakai database itinerary yang sama tanpa login email/password. Tanpa Supabase, aplikasi tetap berjalan secara offline.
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

- **Netlify**: sudah ada `netlify.toml` (build `npm run build`, publish `dist`), jadi cukup
  hubungkan repo lalu deploy. Kalau kredensial Supabase ditaruh di environment variable,
  set `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` di *Site settings → Environment
  variables* sebelum build. Cara cepat tanpa repo: drag & drop folder `dist/` ke
  app.netlify.com/drop.
- **Vercel**: `vercel` di folder proyek
- **GitHub Pages**: upload isi `dist/` ke branch `gh-pages`
- **cPanel / hosting biasa**: upload `dist/index.html` ke `public_html`
- **Google Drive / Dropbox**: file juga bisa dibuka langsung tanpa server

Kalau ingin output terpisah (`dist/assets/*.js`, `*.css`) untuk CDN atau
cache yang lebih baik, jalankan:

```bash
npm run build:split
```

## Sinkronisasi dua perangkat dengan PIN bersama (Supabase)

1. Buat project Supabase.
2. Buka **SQL Editor**, tempel isi `supabase/schema.sql`, lalu ganti `PIN_CONTOH_UBAH_INI` dengan PIN acak panjang milik kalian (disarankan 10–12 digit). Jalankan SQL tersebut. Database hanya menyimpan hash PIN.
3. Ambil **Project URL** dan **Publishable key** dari Project Settings → API Keys.
4. Atur environment variable build:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_TRIP_ID=china-2027`
5. Build dan deploy ulang. Di **Info → Sinkronisasi**, masukkan PIN yang sama pada kedua perangkat.

Tidak ada akun email/password. Aplikasi membaca/menulis melalui dua fungsi PostgreSQL (`get_trip_by_pin` dan `save_trip_by_pin`). Akses langsung ke tabel `trips` dan `trip_access` dicabut untuk role `anon` dan `authenticated`.

**Keamanan:** gunakan PIN acak panjang yang hanya dibagikan kepada dua pengguna. PIN disimpan pada localStorage perangkat setelah diverifikasi agar tidak perlu dimasukkan setiap kali membuka aplikasi. Siapa pun yang memperoleh PIN dapat membaca dan mengubah itinerary. Untuk kebutuhan keamanan lebih tinggi, tambahkan rate limiting di sisi server atau gunakan autentikasi akun.

**Foto itinerary:** saat ini foto ditambahkan menggunakan URL gambar HTTPS yang dapat diakses publik. Foto tidak diunggah ke Storage oleh aplikasi ini.

**Navigasi Amap:** koordinat bawaan berasal dari OpenStreetMap/Nominatim (WGS-84). Aplikasi mengonversinya ke GCJ-02 untuk tampilan Amap dan link marker. Tombol rute membuka Amap untuk menghitung rute/waktu aktual; angka km yang ditampilkan di itinerary adalah jarak garis lurus, bukan jarak jalan. Titik berlabel perkiraan tetap perlu diperiksa di Amap secara manual. Untuk audit koordinat otomatis, isi `AMAP_WEB_KEY` lalu jalankan `node scripts/validate_amap.mjs`; hasilnya disimpan sebagai laporan tanpa mengubah data.

## Struktur

```
index.html            # entry Vite
netlify.toml          # setelan build Netlify (npm run build -> dist)
.env.example          # contoh environment variable Supabase
supabase/schema.sql   # skema database: tabel + policy RLS (jalankan di SQL Editor)
src/
  main.jsx            # mount React
  App.jsx             # layout, tab, state global, localStorage + sinkronisasi
  config.js           # SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, TRIP_ID
  styles.css          # seluruh styling (tema terang & gelap)
  data/trip.js        # SEMUA data perjalanan: hari, aktivitas, rute, checklist, budget
  data/coords.js      # koordinat titik yang tersedia (sebagian masih perkiraan)
  lib/utils.js        # hook useStored, format tanggal & mata uang
  lib/ics.js          # generator file kalender .ics
  lib/sync.js         # klien Supabase RPC dengan verifikasi PIN
  components/
    Icon.jsx          # ikon SVG inline
    Itinerary.jsx     # timeline, filter, catatan, edit hari & aktivitas
    ItemEditor.jsx    # modal edit/tambah/hapus aktivitas
    MapView.jsx       # peta Leaflet: pin per hari, popup, daftar titik
    Sync.jsx          # panel sinkronisasi: PIN bersama, status konflik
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

- Tanpa Supabase, centang aktivitas, catatan, checklist, dan angka budget **disimpan di
  localStorage browser** — per perangkat, tidak tersinkron ke HP lain. Dengan Supabase
  aktif, semuanya ikut tersinkron lewat dokumen JSON yang sama.
- Semua harga & jam adalah **estimasi** yang bisa diedit, bukan harga resmi.
  Cek ulang tiket di 12306 / Trip.com sebelum berangkat.
- Peta memakai tile gratis: **Amap** (paling lancar di China, label Mandarin) dan
  **OpenStreetMap**. Tidak butuh API key. Beberapa titik ditandai *titik perkiraan* —
  koreksi lat/lng lewat modal edit kalau pin meleset. Validasi silang terhadap Amap dapat dijalankan dengan
  `AMAP_WEB_KEY=... node scripts/validate_amap.mjs`; skrip membuat laporan dan tidak mengubah koordinat otomatis.
- Tile peta butuh internet. Kalau lambat di China, buka Amap lewat tombol di tiap
  aktivitas.

## PWA offline support

This version adds a web app manifest, install icons, and a service worker.
After deploying to Netlify, open the site once while online so the app shell
can be cached. On supported Android browsers, use the browser menu and choose
"Install app" / "Add to Home screen". The app shell can then reopen offline.
Itinerary edits are already stored locally by the app; Supabase sync, live map
tiles, and uncached external photos still require internet.

For a standalone APK with automatic website updates, package this PWA as a
Trusted Web Activity (TWA) after the final Netlify domain is known. TWA setup
requires Android Digital Asset Links (assetlinks.json) on that domain and a
signing certificate. A TWA is the recommended route for this combination of
one-time APK installation, online website updates, and service-worker offline
fallback. It is different from a bundled Capacitor APK, which normally needs
a new APK for bundled web-code changes.
