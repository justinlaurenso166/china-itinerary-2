// PIN-based Supabase RPC. The PIN is verified in PostgreSQL; it is never
// embedded in the public build or used to grant direct table access.
export const DEFAULT_TRIP_ID = 'china-2027'

export class SyncError extends Error {
  constructor(message, code = 'unknown') {
    super(message)
    this.name = 'SyncError'
    this.code = code
  }
}

function baseUrl(url) { return (url || '').trim().replace(/\/+$/, '') }

async function rpc({ url, key, name, body }) {
  let response
  try {
    response = await fetch(`${baseUrl(url)}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new SyncError('Tidak bisa menghubungi Supabase. Periksa koneksi internet.', 'network')
  }
  const raw = await response.text()
  let data
  try { data = raw ? JSON.parse(raw) : null } catch { data = raw }
  if (!response.ok) {
    const message = data?.message || data?.details || data?.hint || `HTTP ${response.status}`
    throw new SyncError(message, response.status === 401 || response.status === 403 ? 'auth' : 'request')
  }
  if (data?.ok === false) {
    if (data.code === 'bad_pin') throw new SyncError('PIN salah. Periksa kembali PIN bersama.', 'auth')
    if (data.code === 'conflict') throw new SyncError('Data sudah berubah di perangkat lain.', 'conflict')
    throw new SyncError(data.message || 'Permintaan database ditolak.', 'request')
  }
  return data
}

export async function signIn({ url, key, pin, id }) {
  const data = await fetchTrip({ url, key, session: { pin }, id })
  return { pin, verified: true, initial: data }
}
export async function signUp() {
  throw new SyncError('Pembuatan akun tidak diperlukan. Atur PIN melalui SQL Supabase.', 'request')
}
export async function signOut() { return true }
export function sessionExpiring() { return false }
export async function refreshSession({ session }) { return session }

export async function fetchTrip({ url, key, session, id }) {
  const result = await rpc({
    url, key, name: 'get_trip_by_pin',
    body: { p_trip_id: id, p_pin: session?.pin || '' },
  })
  return result?.row || null
}

export async function saveTrip({ url, key, session, id, data, version }) {
  const result = await rpc({
    url, key, name: 'save_trip_by_pin',
    body: { p_trip_id: id, p_pin: session?.pin || '', p_data: data, p_expected_version: version },
  })
  if (!result?.row) throw new SyncError('Database tidak mengembalikan data setelah menyimpan.', 'server')
  return result.row
}

export async function overwriteTrip({ url, key, session, id, data, version }) {
  // Force overwrite is intentionally not exposed by the PIN RPC. Re-read and
  // save with the current version to preserve optimistic concurrency safety.
  const remote = await fetchTrip({ url, key, session, id })
  return saveTrip({ url, key, session, id, data, version: remote?.version ?? version })
}

export function friendlyError(error) {
  if (error?.code === 'network') return 'Tidak ada koneksi ke Supabase. Coba lagi.'
  if (error?.code === 'auth') return 'PIN tidak benar atau akses belum dikonfigurasi.'
  if (error?.code === 'conflict') return 'Data sudah diubah di perangkat lain.'
  return error?.message || 'Terjadi kesalahan.'
}
