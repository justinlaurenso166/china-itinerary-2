// Klien Supabase minimal (REST + Auth) tanpa dependency tambahan.
// Cukup untuk kebutuhan satu itinerary bersama dua orang:
// satu baris di tabel `trips` berisi seluruh dokumen itinerary (JSON).

export const DEFAULT_TRIP_ID = import.meta.env.VITE_TRIP_ID || 'china-2027'

export class SyncError extends Error {
  constructor(message, code = 'unknown', extra = {}) {
    super(message)
    this.name = 'SyncError'
    this.code = code
    Object.assign(this, extra)
  }
}

export function cleanUrl(url) {
  return (url || '').trim().replace(/\/+$/, '')
}

export function isValidUrl(url) {
  return /^https?:\/\/[^\s]+\.[^\s]+/.test(cleanUrl(url))
}

function headers(key, token) {
  return {
    apikey: key,
    Authorization: `Bearer ${token || key}`,
    'Content-Type': 'application/json',
  }
}

async function parse(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function request(url, path, { method = 'GET', key, token, body, prefer } = {}) {
  let res
  try {
    res = await fetch(url + path, {
      method,
      headers: { ...headers(key, token), ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (e) {
    throw new SyncError('Tidak bisa menghubungi server. Periksa koneksi internet.', 'network')
  }

  const data = await parse(res)
  if (!res.ok) {
    const msg =
      (data && (data.msg || data.message || data.error_description || data.error)) ||
      `HTTP ${res.status}`
    const code =
      res.status === 401 || res.status === 403
        ? 'auth'
        : res.status === 409
        ? 'conflict'
        : res.status >= 500
        ? 'server'
        : 'request'
    throw new SyncError(String(msg), code, { status: res.status, body: data })
  }
  return data
}

const AUTH = '/auth/v1'

export async function signIn({ url, key, email, password }) {
  const data = await request(cleanUrl(url), `${AUTH}/token?grant_type=password`, {
    method: 'POST',
    key,
    body: { email: email.trim(), password },
  })
  if (!data?.access_token) throw new SyncError('Login gagal: token tidak diterima.', 'auth')
  return toSession(data, email)
}

export async function signUp({ url, key, email, password }) {
  const data = await request(cleanUrl(url), `${AUTH}/signup`, {
    method: 'POST',
    key,
    body: { email: email.trim(), password },
  })
  if (data?.access_token) return toSession(data, email)
  // Proyek dengan konfirmasi email aktif: belum ada sesi.
  throw new SyncError(
    'Akun dibuat, tapi perlu konfirmasi email dulu. Cek inbox, atau matikan "Confirm email" di Supabase → Authentication → Sign In / Providers.',
    'confirm'
  )
}

export async function signOut({ url, key, session }) {
  try {
    await request(cleanUrl(url), `${AUTH}/logout`, { method: 'POST', key, token: session?.access })
  } catch {
    /* offline / token sudah kedaluwarsa — abaikan */
  }
}

export async function refreshSession({ url, key, session }) {
  if (!session?.refresh) throw new SyncError('Sesi habis, silakan masuk lagi.', 'auth')
  const data = await request(cleanUrl(url), `${AUTH}/token?grant_type=refresh_token`, {
    method: 'POST',
    key,
    body: { refresh_token: session.refresh },
  })
  if (!data?.access_token) throw new SyncError('Sesi habis, silakan masuk lagi.', 'auth')
  return toSession(data, session.email)
}

function toSession(data, email) {
  const expires = Number(data.expires_in || 3600)
  return {
    access: data.access_token,
    refresh: data.refresh_token || '',
    exp: Date.now() + expires * 1000,
    email: data.user?.email || email,
    uid: data.user?.id || '',
  }
}

export function sessionExpiring(session) {
  return !session?.access || !session.exp || session.exp - 60000 < Date.now()
}

// Ambil dokumen trip; null kalau belum ada.
export async function fetchTrip({ url, key, session, id }) {
  const rows = await request(
    cleanUrl(url),
    `/rest/v1/trips?id=eq.${encodeURIComponent(id)}&select=id,data,version,updated_at,updated_by`,
    { key, token: session.access }
  )
  if (!Array.isArray(rows) || rows.length === 0) return null
  return rows[0]
}

// Simpan dengan pemeriksaan versi (optimistic lock).
// version = versi yang sedang dipegang klien; server hanya menerima kalau masih sama.
export async function saveTrip({ url, key, session, id, data, version, email }) {
  const base = cleanUrl(url)
  const payload = {
    data,
    version: version + 1,
    updated_at: new Date().toISOString(),
    updated_by: email || session.email || '',
  }

  if (version === 0) {
    const created = await request(base, '/rest/v1/trips', {
      method: 'POST',
      key,
      token: session.access,
      body: { id, ...payload },
      prefer: 'return=representation',
    })
    const row = Array.isArray(created) ? created[0] : created
    if (!row) throw new SyncError('Server tidak mengembalikan data setelah menyimpan.', 'server')
    return row
  }

  const updated = await request(
    base,
    `/rest/v1/trips?id=eq.${encodeURIComponent(id)}&version=eq.${version}`,
    {
      method: 'PATCH',
      key,
      token: session.access,
      body: payload,
      prefer: 'return=representation',
    }
  )
  const row = Array.isArray(updated) ? updated[0] : updated
  if (!row) {
    throw new SyncError('Data sudah berubah di perangkat lain.', 'conflict')
  }
  return row
}

// Paksa timpa (dipakai setelah pengguna memilih versi lokal).
export async function overwriteTrip({ url, key, session, id, data, version, email }) {
  const base = cleanUrl(url)
  const payload = {
    data,
    version: version + 1,
    updated_at: new Date().toISOString(),
    updated_by: email || session.email || '',
  }
  const updated = await request(base, `/rest/v1/trips?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    key,
    token: session.access,
    body: payload,
    prefer: 'return=representation',
  })
  const row = Array.isArray(updated) ? updated[0] : updated
  if (!row) throw new SyncError('Gagal menimpa data di server.', 'server')
  return row
}

export function friendlyError(e) {
  if (!e) return 'Terjadi kesalahan.'
  if (e.code === 'network') return 'Tidak ada koneksi ke Supabase. Coba lagi.'
  if (e.code === 'auth') return 'Email atau password salah, atau sesi sudah habis.'
  if (e.code === 'conflict') return 'Data sudah diubah di perangkat lain.'
  return e.message || 'Terjadi kesalahan.'
}