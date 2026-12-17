import { useEffect, useState } from 'react'
import { categories } from '../data/trip'
import Icon from './Icon'

const empty = {
  time: '',
  title: '',
  zh: '',
  cat: 'free',
  duration: '',
  transport: '',
  cost: '',
  note: '',
  map: '',
  photo: '',
  photos: [],
  lat: '',
  lng: '',
}

const str = (v) => (v == null ? '' : String(v))

export default function ItemEditor({ open, mode, day, item, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    setForm(
      item
        ? {
            ...empty,
            ...item,
            time: str(item.time),
            title: str(item.title),
            zh: str(item.zh),
            duration: str(item.duration),
            transport: str(item.transport),
            note: str(item.note),
            map: str(item.map),
            photo: str(item.photo),
            photos: Array.isArray(item.photos) ? item.photos : [],
            cost: item.cost ?? '',
            lat: item.lat ?? '',
            lng: item.lng ?? '',
          }
        : empty
    )
  }, [open, item])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function submit(e) {
    e.preventDefault()
    const s = (v) => str(v).trim()
    if (!s(form.title)) {
      setError('Nama tempat / kegiatan wajib diisi.')
      return
    }
    const latRaw = s(form.lat)
    const lngRaw = s(form.lng)
    const hasCoords = latRaw !== '' && lngRaw !== ''
    const lat = Number(latRaw)
    const lng = Number(lngRaw)
    if (latRaw !== lngRaw && (latRaw === '' || lngRaw === '')) {
      setError('Isi latitude dan longitude sekaligus, atau kosongkan keduanya.')
      return
    }
    if (hasCoords && (Number.isNaN(lat) || Number.isNaN(lng))) {
      setError('Koordinat harus berupa angka (contoh: 22.5431).')
      return
    }
    const coordsChanged = hasCoords
      ? String(lat) !== String(item?.lat ?? '') || String(lng) !== String(item?.lng ?? '')
      : item?.lat !== undefined

    onSave({
      time: s(form.time),
      title: s(form.title),
      zh: s(form.zh),
      cat: form.cat,
      duration: s(form.duration),
      transport: s(form.transport),
      cost: s(form.cost) === '' ? undefined : Number(form.cost),
      note: s(form.note),
      map: s(form.map),
      photo: s(form.photo),
      photos: Array.isArray(form.photos) ? form.photos : [],
      lat: hasCoords ? lat : undefined,
      lng: hasCoords ? lng : undefined,
      ...(coordsChanged ? { approx: false } : {}),
    })
  }

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Edit aktivitas">
        <div className="sheet-head">
          <div>
            <span className="sheet-eyebrow">{mode === 'edit' ? 'Edit aktivitas' : 'Aktivitas baru'}</span>
            <h3>{day ? `Hari ${day.n} · ${day.headline}` : 'Aktivitas'}</h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Tutup">
            <Icon name="x" size={16} />
          </button>
        </div>

        <form className="sheet-body" onSubmit={submit}>
          <div className="grid-2">
            <label className="field">
              <span>Jam</span>
              <input placeholder="10.00" value={form.time} onChange={(e) => set('time', e.target.value)} />
            </label>
            <label className="field">
              <span>Kategori</span>
              <select value={form.cat} onChange={(e) => set('cat', e.target.value)}>
                {Object.entries(categories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span>Nama tempat / kegiatan *</span>
            <input
              placeholder="Contoh: Canton Tower"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              autoFocus
            />
          </label>

          <label className="field">
            <span>Nama Mandarin (opsional)</span>
            <input placeholder="广州塔" value={form.zh} onChange={(e) => set('zh', e.target.value)} />
          </label>

          <div className="grid-2">
            <label className="field">
              <span>Durasi</span>
              <input
                placeholder="±2 j"
                value={form.duration}
                onChange={(e) => set('duration', e.target.value)}
              />
            </label>
            <label className="field">
              <span>Biaya estimasi (¥)</span>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={form.cost}
                onChange={(e) => set('cost', e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span>Transport dari titik sebelumnya</span>
            <input
              placeholder="Mobil ±10 mnt · 6 km"
              value={form.transport}
              onChange={(e) => set('transport', e.target.value)}
            />
          </label>

          <label className="field">
            <span>Catatan / tips</span>
            <textarea
              rows={3}
              placeholder="Jam buka, antrean, apa yang wajib dicoba…"
              value={form.note}
              onChange={(e) => set('note', e.target.value)}
            />
          </label>

          <div className="field">
            <span>Foto referensi pose (bisa pilih beberapa foto)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={async (e) => {
                const files = Array.from(e.target.files || [])
                if (!files.length) return
                try {
                  const compressed = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
                    const reader = new FileReader()
                    reader.onerror = () => reject(new Error('Gagal membaca salah satu foto.'))
                    reader.onload = () => {
                      const img = new Image()
                      img.onerror = () => reject(new Error('Format foto tidak dapat dibaca.'))
                      img.onload = () => {
                        const max = 1600
                        const scale = Math.min(1, max / Math.max(img.width, img.height))
                        const canvas = document.createElement('canvas')
                        canvas.width = Math.round(img.width * scale)
                        canvas.height = Math.round(img.height * scale)
                        const ctx = canvas.getContext('2d')
                        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
                        resolve(canvas.toDataURL('image/jpeg', 0.78))
                      }
                      img.src = reader.result
                    }
                    reader.readAsDataURL(file)
                  })))
                  setForm((f) => ({ ...f, photos: [...(f.photos || []), ...compressed] }))
                  setError('')
                } catch (err) {
                  setError(err.message || 'Gagal memproses foto.')
                }
                e.target.value = ''
              }}
            />
            <p className="hint">Foto otomatis diperkecil agar lebih ringan saat disimpan dan disinkronkan. Pilih beberapa foto sekaligus atau tambahkan lagi nanti.</p>
            {(form.photos || []).length > 0 && (
              <div className="pose-photo-grid">
                {form.photos.map((src, index) => (
                  <div className="pose-photo-thumb" key={`${index}-${src.slice(0, 24)}`}>
                    <a href={src} target="_blank" rel="noreferrer">
                      <img src={src} alt={`Referensi pose ${index + 1}`} />
                    </a>
                    <button type="button" className="btn-icon sm danger" aria-label="Hapus foto" onClick={() => set('photos', form.photos.filter((_, i) => i !== index))}>
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="field">
            <span>URL foto tempat (opsional, jika memakai tautan)</span>
            <input
              type="url"
              placeholder="https://.../foto-tempat.jpg"
              value={form.photo}
              onChange={(e) => set('photo', e.target.value)}
            />
          </label>

          <label className="field">
            <span>Nama tempat untuk peta</span>
            <input
              placeholder="Canton Tower Guangzhou"
              value={form.map}
              onChange={(e) => set('map', e.target.value)}
            />
          </label>

          <div className="grid-2">
            <label className="field">
              <span>Latitude</span>
              <input
                placeholder="23.1090"
                value={form.lat}
                onChange={(e) => set('lat', e.target.value)}
              />
            </label>
            <label className="field">
              <span>Longitude</span>
              <input
                placeholder="113.3191"
                value={form.lng}
                onChange={(e) => set('lng', e.target.value)}
              />
            </label>
          </div>
          <p className="hint">
            Lat/lng wajib angka (kosongkan keduanya kalau tidak mau tampil di peta). Koreksi kalau titik
            di peta meleset — klik kanan di Google Maps untuk melihat koordinat.
          </p>

          {error && <p className="form-error">{error}</p>}

          <div className="sheet-actions">
            {mode === 'edit' && (
              <button
                type="button"
                className="btn ghost danger"
                onClick={() => {
                  if (window.confirm(`Hapus "${form.title}" dari itinerary?`)) onDelete()
                }}
              >
                <Icon name="trash" size={14} /> Hapus
              </button>
            )}
            <span className="spacer" />
            <button type="button" className="btn ghost" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn primary">
              <Icon name="check" size={14} /> Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}