import { useState } from 'react'
import Icon from './Icon'

const STATUS = {
  off: { label: 'Belum aktif', tone: 'muted' },
  idle: { label: 'Siap', tone: 'muted' },
  syncing: { label: 'Menyinkronkan…', tone: 'busy' },
  ok: { label: 'Tersinkron', tone: 'ok' },
  dirty: { label: 'Ada perubahan belum diunggah', tone: 'warn' },
  error: { label: 'Gagal sinkron', tone: 'bad' },
  conflict: { label: 'Konflik — data berubah di perangkat lain', tone: 'bad' },
}

function timeAgo(ts) {
  if (!ts) return '—'
  const diff = Math.round((Date.now() - ts) / 1000)
  if (diff < 45) return 'baru saja'
  if (diff < 3600) return `${Math.round(diff / 60)} mnt lalu`
  if (diff < 86400) return `${Math.round(diff / 3600)} jam lalu`
  return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

export default function Sync({
  cfg,
  enabled,
  session,
  meta,
  status,
  message,
  busy,
  onSignIn,
  onSignUp,
  onSignOut,
  onSyncNow,
  onUseCloud,
  onOverwrite,
}) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [localError, setLocalError] = useState('')

  const st = STATUS[enabled ? status : 'off'] || STATUS.off
  const ready = form.email.trim() && form.password

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function submit(kind) {
    setLocalError('')
    if (!form.email.trim() || !form.password) {
      setLocalError('Email dan password wajib diisi.')
      return
    }
    if (form.password.length < 6) {
      setLocalError('Password minimal 6 karakter (aturan default Supabase).')
      return
    }
    const payload = { email: form.email.trim(), password: form.password }
    if (kind === 'signup') onSignUp(payload)
    else onSignIn(payload)
  }

  return (
    <div className="panel sync-panel">
      <div className="panel-head">
        <div>
          <h3>
            <span className="group-icon">
              <Icon name="cloud" size={15} />
            </span>
            Sinkronisasi dua orang
          </h3>
          <p className="muted small">
            {!enabled
              ? 'Belum tersambung ke Supabase — itinerary tetap jalan dan tersimpan di browser ini.'
              : session
              ? 'Perubahan di perangkat mana pun masuk ke satu dokumen di Supabase.'
              : 'Masuk dengan akun kalian supaya itinerary di dua perangkat selalu sama.'}
          </p>
        </div>
        <span className={`sync-pill ${st.tone}`}>
          <i />
          {st.label}
        </span>
      </div>

      {!enabled && (
        <div className="sync-setup">
          <p className="hint">
            Database Supabase belum disetel di build ini. Cukup sekali di awal, tidak perlu diisi
            dari halaman ini:
          </p>
          <ol className="sync-steps">
            <li>
              Buat project di <strong>supabase.com</strong> → <em>SQL Editor</em> → jalankan file{' '}
              <code>supabase/schema.sql</code> (sudah ada di folder project).
            </li>
            <li>
              <em>Authentication → Users</em> → tambahkan dua email + password kalian.
            </li>
            <li>
              Salin <strong>Project URL</strong> dan <strong>anon public key</strong> (Project
              Settings → API) ke <code>src/config.js</code>, atau ke environment variable{' '}
              <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di Netlify.
            </li>
            <li>
              Build & deploy ulang. Setelah itu panel ini hanya menampilkan form email + password.
            </li>
          </ol>
          <p className="hint">
            Detail langkahnya ada di <code>README.md</code> bagian “Sinkronisasi dua orang”.
          </p>
        </div>
      )}

      {enabled && !session && (
        <div className="sync-form">
          <div className="grid-2">
            <label className="field">
              <span>Email</span>
              <input
                placeholder="nama@email.com"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                autoComplete="username"
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                placeholder="min. 6 karakter"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                autoComplete="current-password"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submit('signin')
                }}
              />
            </label>
          </div>

          {(localError || message) && (
            <p className={localError ? 'form-error' : 'sync-message'}>{localError || message}</p>
          )}

          <div className="actions-row">
            <button
              type="button"
              className="btn primary"
              disabled={busy || !ready}
              onClick={() => submit('signin')}
            >
              <Icon name="check" size={15} /> {busy ? 'Memproses…' : 'Masuk'}
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={busy || !ready}
              onClick={() => submit('signup')}
            >
              Buat akun
            </button>
          </div>

          <p className="hint">
            Pakai akun yang sama di kedua perangkat, atau dua akun berbeda — keduanya harus
            didaftarkan di tabel <code>trip_members</code> (lihat <code>supabase/schema.sql</code>).
            ID trip: <code>{cfg.tripId}</code>. Tanpa login, itinerary tetap jalan offline.
          </p>
        </div>
      )}

      {enabled && session && (
        <>
          <div className="sync-account">
            <div className="sync-who">
              <span className="avatar-dot">{(session.email || '?').slice(0, 1).toUpperCase()}</span>
              <div>
                <strong>{session.email}</strong>
                <span className="muted small">
                  {meta.version > 0
                    ? `Versi ${meta.version} · terakhir ${timeAgo(meta.at)}`
                    : 'Belum ada data di cloud'}
                  {meta.by ? ` · oleh ${meta.by}` : ''}
                </span>
              </div>
            </div>
            <div className="actions-row tight">
              <button type="button" className="btn ghost sm" disabled={busy} onClick={onSyncNow}>
                <Icon name="refresh" size={14} /> {busy ? 'Tunggu…' : 'Sinkron sekarang'}
              </button>
              <button type="button" className="btn ghost sm" onClick={onSignOut}>
                Keluar
              </button>
            </div>
          </div>

          {status === 'conflict' && (
            <div className="sync-conflict">
              <strong>Ada versi yang lebih baru di cloud.</strong>
              <p>
                Perangkat lain menyimpan perubahan lebih dulu. Pilih mau pakai yang mana — yang tidak
                dipilih akan hilang.
              </p>
              <div className="actions-row">
                <button type="button" className="btn primary" disabled={busy} onClick={onUseCloud}>
                  Pakai versi cloud
                </button>
                <button type="button" className="btn ghost danger" disabled={busy} onClick={onOverwrite}>
                  Timpa dengan versi ini
                </button>
              </div>
            </div>
          )}

          {message && status !== 'conflict' && <p className="sync-message">{message}</p>}

          <p className="hint">
            Sinkron otomatis tiap beberapa detik setelah kamu berhenti mengedit, dan saat tab kembali
            dibuka. Data tetap bisa dipakai offline — perubahan akan diunggah saat online.
          </p>
        </>
      )}
    </div>
  )
}