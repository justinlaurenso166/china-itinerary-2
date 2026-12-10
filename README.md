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
- **Sinkronisasi dua orang (opsional, Supabase)** — itinerary yang sama bisa dibuka di
  dua perangkat/akun, perubahan otomatis terkirim ke cloud dan ditarik lagi. Tanpa akun,
  aplikasi tetap jalan penuh secara offline.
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
  set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` di *Site settings → Environment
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

## Sinkronisasi dua orang (Supabase, gratis)

Fitur ini **opsional**. Kalau tidak dipakai, itinerary tetap tersimpan di browser
masing-masing. Untuk dua orang yang mengedit itinerary yang sama, siapkan satu
project Supabase (free tier cukup):

1. Daftar di **supabase.com** → **New project** (tunggu ±2 menit sampai database siap).
2. Buka **SQL Editor** → tempel isi file **`supabase/schema.sql`** → ganti dua alamat email
   contoh dengan email kalian → **Run**. File ini membuat tabel `trips`, tabel
   `trip_members`, dan policy RLS.
3. **Authentication → Users → Add user**: buat dua akun (email + password) untuk kalian.
   Matikan juga *Confirm email* di *Authentication → Providers → Email* kalau ingin bisa
   daftar sendiri dari aplikasi.
4. **Project Settings → API**: salin **Project URL** dan **anon public key**.
5. Isi keduanya di salah satu tempat berikut:
   - `src/config.js` — dua konstanta di bagian atas file, atau
   - environment variable **`VITE_SUPABASE_URL`** dan **`VITE_SUPABASE_ANON_KEY`**
     (Netlify: *Site settings → Environment variables*, lalu **Deploys → Trigger deploy**).
6. Build ulang (`npm run build`) dan deploy. Panel **Info → Sinkronisasi** sekarang hanya
   berisi email + password → **Masuk**. Pakai akun yang sama di kedua perangkat, atau dua
   akun berbeda yang keduanya terdaftar di `trip_members`.

Cara kerjanya:

- Seluruh isi itinerary disimpan sebagai **satu dokumen JSON** di tabel `trips`, dengan
  kolom `version` sebagai penjaga urutan (optimistic locking).
- Perubahan dikirim otomatis ±2 detik setelah berhenti mengetik; aplikasi juga menarik
  perubahan tiap 15 detik dan saat tab kembali dibuka.
- Kalau dua orang mengedit bagian berbeda dalam waktu berdekatan, aplikasi **tidak
  menggabungkan otomatis**: muncul pemberitahuan konflik dengan dua pilihan —
  *Pakai versi cloud* atau *Timpa dengan versi ini*. Satu orang bisa menimpa pekerjaan
  orang lain, jadi biasakan menekan **Sinkron sekarang** sebelum mengedit panjang.
- `anon key` boleh terlihat di browser: akses dibatasi RLS, hanya email yang terdaftar di
  `trip_members` yang bisa membaca/menulis ID trip tersebut.
- Sinkronisasi butuh alamat **https** (atau `localhost`). Kalau file `dist/index.html`
  dibuka langsung lewat `file://`, semua fitur lain tetap jalan tapi login Supabase
  diblokir browser.

## Struktur

```
index.html            # entry Vite
netlify.toml          # setelan build Netlify (npm run build -> dist)
.env.example          # contoh environment variable Supabase
supabase/schema.sql   # skema database: tabel + policy RLS (jalankan di SQL Editor)
src/
  main.jsx            # mount React
  App.jsx             # layout, tab, state global, localStorage + sinkronisasi
  config.js           # SUPABASE_URL, SUPABASE_ANON_KEY, TRIP_ID
  styles.css          # seluruh styling (tema terang & gelap)
  data/trip.js        # SEMUA data perjalanan: hari, aktivitas, rute, checklist, budget
  data/coords.js      # koordinat tiap titik (hasil geocoding, 52 titik)
  lib/utils.js        # hook useStored, format tanggal & mata uang
  lib/ics.js          # generator file kalender .ics
  lib/sync.js         # klien Supabase (auth + REST), tanpa dependency
  components/
    Icon.jsx          # ikon SVG inline
    Itinerary.jsx     # timeline, filter, catatan, edit hari & aktivitas
    ItemEditor.jsx    # modal edit/tambah/hapus aktivitas
    MapView.jsx       # peta Leaflet: pin per hari, popup, daftar titik
    Sync.jsx          # panel sinkronisasi: login email+password, status konflik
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
  koreksi lat/lng lewat modal edit kalau pin meleset.
- Tile peta butuh internet. Kalau lambat di China, buka Amap lewat tombol di tiap
  aktivitas.