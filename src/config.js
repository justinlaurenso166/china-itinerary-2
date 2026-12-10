// ============================================================
// Konfigurasi Supabase
// ------------------------------------------------------------
// Isi dua nilai di bawah dengan milik project Supabase kamu
// (Project Settings → API). Bisa juga lewat environment variable
// VITE_SUPABASE_URL / VITE_VITE_SUPABASE_PUBLISHABLE_KEY saat build
// (misalnya di Netlify: Site settings → Environment variables).
//
// Kalau dua nilai ini kosong, aplikasi tetap jalan penuh secara
// offline dan panel sinkronisasi hanya menampilkan petunjuk.
// ============================================================

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''

export const VITE_SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_VITE_SUPABASE_PUBLISHABLE_KEY || ''

// Semua perangkat harus memakai ID yang sama.
export const TRIP_ID = import.meta.env.VITE_TRIP_ID || 'china-2027'

export const SYNC_ENABLED = Boolean(SUPABASE_URL && VITE_SUPABASE_PUBLISHABLE_KEY)

export const SYNC = {
  url: SUPABASE_URL,
  key: VITE_SUPABASE_PUBLISHABLE_KEY,
  tripId: TRIP_ID,
}