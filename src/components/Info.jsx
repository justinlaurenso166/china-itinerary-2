import { infoSections } from '../data/trip'
import Icon from './Icon'

export default function Info({ details, setDetails, onExport, onPrint, onReset }) {
  function set(key, value) {
    setDetails({ ...details, [key]: value })
  }

  return (
    <div className="view">
      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>Data perjalanan</h3>
            <p className="muted small">Lengkapi bagian ini supaya rute bandara & titik jemput bisa dipastikan.</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Hotel Shenzhen</span>
            <input
              placeholder="Nama + alamat"
              value={details.hotelShenzhen || ''}
              onChange={(e) => set('hotelShenzhen', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Hotel Guangzhou</span>
            <input
              placeholder="Nama + alamat"
              value={details.hotelGuangzhou || ''}
              onChange={(e) => set('hotelGuangzhou', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Hotel Zhuhai</span>
            <input
              placeholder="Nama + alamat"
              value={details.hotelZhuhai || ''}
              onChange={(e) => set('hotelZhuhai', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Jumlah orang</span>
            <input
              type="number"
              min="1"
              value={details.travelers || 2}
              onChange={(e) => set('travelers', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Penerbangan tiba (KL → SZX)</span>
            <input
              placeholder="MH 522 · berangkat 25 Mar 20.10 · tiba 26 Mar 00.15 (+1)"
              value={details.arrival || ''}
              onChange={(e) => set('arrival', e.target.value)}
            />
          </label>
          <label className="field">
            <span>Penerbangan pulang</span>
            <input
              placeholder="Tanggal · jam · bandara"
              value={details.departure || ''}
              onChange={(e) => set('departure', e.target.value)}
            />
          </label>
        </div>

        <div className="actions-row">
          <button type="button" className="btn primary" onClick={onExport}>
            <Icon name="calendar" size={15} /> Ekspor ke kalender (.ics)
          </button>
          <button type="button" className="btn ghost" onClick={onPrint}>
            <Icon name="print" size={15} /> Cetak / simpan PDF
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head tight">
          <h3>
            <span className="group-icon">
              <Icon name="pencil" size={15} />
            </span>
            Kelola itinerary
          </h3>
        </div>
        <ul className="info-list">
          <li>Ubah jam, nama tempat, kategori, biaya, catatan, dan titik peta lewat ikon pensil di setiap aktivitas.</li>
          <li>Tambah atau hapus aktivitas kapan saja; judul hari dan kota juga bisa diubah.</li>
          <li>Perubahan langsung tersimpan di perangkat ini. Kalau sinkronisasi aktif, perubahan juga dikirim ke cloud.</li>
          <li>Tanpa akun, itinerary tetap jalan offline — ekspor .ics kalau mau pindah perangkat.</li>
        </ul>
        <div className="actions-row">
          <button type="button" className="btn ghost danger" onClick={onReset}>
            <Icon name="x" size={15} /> Atur ulang ke itinerary awal
          </button>
        </div>
      </div>

      {infoSections.map((s) => (
        <div className="panel" key={s.id}>
          <div className="panel-head tight">
            <h3>
              <span className="group-icon">
                <Icon name={s.icon} size={15} />
              </span>
              {s.title}
            </h3>
          </div>
          <ul className="info-list">
            {s.body.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      ))}

      <p className="disclaimer">
        <Icon name="info" size={13} /> Informasi di sini bersifat praktis, bukan resmi. Harga tiket,
        jadwal kereta, dan aturan masuk bisa berubah — selalu cek 12306 / Trip.com sebelum berangkat.
      </p>
    </div>
  )
}