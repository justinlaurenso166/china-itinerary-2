import { useState } from 'react'
import Icon from './Icon'

const STATUS = {
  off: ['Belum aktif', 'muted'], idle: ['Siap', 'muted'], syncing: ['Menyinkronkan…', 'busy'],
  ok: ['Tersinkron', 'ok'], dirty: ['Ada perubahan belum diunggah', 'warn'],
  error: ['Gagal sinkron', 'bad'], conflict: ['Konflik — data berubah di perangkat lain', 'bad'],
}

export default function Sync({ enabled, session, meta, status, message, busy, onSignIn, onSignOut, onSyncNow, onUseCloud, onOverwrite }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [stLabel, tone] = STATUS[enabled ? status : 'off'] || STATUS.off

  function connect(e) {
    e.preventDefault()
    if (pin.trim().length < 6) { setError('Masukkan PIN bersama minimal 6 karakter.'); return }
    setError('')
    onSignIn({ pin: pin.trim() })
  }

  return <section className="panel sync-panel">
    <div className="panel-head"><div><h3><span className="group-icon"><Icon name="cloud" size={15} /></span> Sinkronisasi dua perangkat</h3>
      <p className="muted small">{!enabled ? 'Konfigurasi Supabase belum tersedia.' : session ? 'Kedua perangkat berbagi satu itinerary melalui PIN bersama.' : 'Masukkan PIN yang sama pada kedua perangkat. Tidak perlu akun email.'}</p>
    </div><span className={`sync-pill ${tone}`}><i />{stLabel}</span></div>

    {!enabled && <div className="sync-setup"><p className="hint">Tambahkan VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY pada environment build, lalu jalankan SQL di <code>supabase/schema.sql</code>.</p></div>}

    {enabled && !session && <form className="sync-form" onSubmit={connect}>
      <label className="field"><span>PIN perjalanan</span><div className="pin-input-wrap"><input type={showPin ? 'text' : 'password'} value={pin} onChange={e => setPin(e.target.value)} placeholder="Masukkan PIN bersama" autoComplete="current-password" /></div></label>
      {(error || message) && <p className="form-error">{error || message}</p>}
      <div className="actions-row"><button className="btn primary" type="submit" disabled={busy || !pin.trim()}><Icon name="lock" size={14} /> {busy ? 'Memeriksa…' : 'Hubungkan'}</button>
      <button className="btn ghost" type="button" onClick={() => setShowPin(v => !v)}>{showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}</button></div>
      <p className="hint">PIN diverifikasi oleh fungsi database. Jangan gunakan PIN pendek atau PIN yang dipakai untuk rekening/perangkat lain.</p>
    </form>}

    {enabled && session && <>
      <div className="sync-account"><div className="sync-who"><span className="avatar-dot"><Icon name="lock" size={14} /></span><div><strong>PIN terverifikasi</strong><span className="muted small">{meta.version > 0 ? `Versi ${meta.version}` : 'Database siap'}{meta.at ? ` · diperbarui ${new Date(meta.at).toLocaleString('id-ID')}` : ''}</span></div></div>
        <div className="actions-row tight"><button className="btn ghost sm" type="button" disabled={busy} onClick={onSyncNow}><Icon name="refresh" size={14} /> Sinkron sekarang</button><button className="btn ghost sm" type="button" onClick={onSignOut}>Putuskan</button></div></div>
      {status === 'conflict' && <div className="sync-conflict"><strong>Ada perubahan dari perangkat lain.</strong><p>Pilih versi cloud untuk memuat data terbaru, atau timpa dengan perubahan perangkat ini.</p><div className="actions-row"><button className="btn primary" type="button" disabled={busy} onClick={onUseCloud}>Pakai versi cloud</button><button className="btn ghost danger" type="button" disabled={busy} onClick={onOverwrite}>Coba simpan versi ini</button></div></div>}
      {message && status !== 'conflict' && <p className="sync-message">{message}</p>}
      <p className="hint">Sinkron otomatis setelah perubahan, saat tab aktif kembali, dan setiap 15 detik. PIN tersimpan pada perangkat ini sampai kamu memilih Putuskan.</p>
    </>}
  </section>
}
