import { useMemo } from 'react'
import { budgetPlan } from '../data/trip'
import Icon from './Icon'
import { rupiah, yuan } from '../lib/utils'

export default function Budget({ days, plan, setPlan, rate, setRate, actual, setActual, travelers }) {
  const totalCny = plan.reduce((s, p) => s + Number(p.amount || 0), 0)
  const totalIdr = totalCny * rate
  const totalActual = plan.reduce((s, p) => s + Number(actual[p.id] || 0), 0)

  const perDay = useMemo(() => {
    const dailyBase =
      plan.filter((p) => ['makan', 'transport'].includes(p.id)).reduce((s, p) => s + Number(p.amount || 0), 0) / 9
    return days.map((d) => {
      const tickets = d.items.reduce((s, i) => s + (i.cost || 0), 0)
      return { id: d.id, n: d.n, city: d.city, amount: Math.round(dailyBase + tickets) }
    })
  }, [plan, days])

  const maxDay = Math.max(...perDay.map((d) => d.amount), 1)
  const perPerson = totalCny / Math.max(1, Number(travelers) || 1)

  function updateAmount(id, value) {
    setPlan(plan.map((p) => (p.id === id ? { ...p, amount: Number(value) || 0 } : p)))
  }

  return (
    <div className="view">
      <div className="budget-grid">
        <div className="stat-card accent">
          <span className="stat-label">Total estimasi</span>
          <strong className="stat-value">¥{rupiah(totalCny)}</strong>
          <span className="stat-sub">≈ Rp {rupiah(totalIdr)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Per orang</span>
          <strong className="stat-value">¥{rupiah(perPerson)}</strong>
          <span className="stat-sub">≈ Rp {rupiah(perPerson * rate)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Rata-rata / hari</span>
          <strong className="stat-value">¥{rupiah(totalCny / 9)}</strong>
          <span className="stat-sub">9 hari perjalanan</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Sudah tercatat</span>
          <strong className="stat-value">¥{rupiah(totalActual)}</strong>
          <span className={`stat-sub ${totalActual > totalCny ? 'warn' : ''}`}>
            {totalActual > totalCny
              ? `Lewat ¥${rupiah(totalActual - totalCny)} dari rencana`
              : `Sisa ¥${rupiah(totalCny - totalActual)}`}
          </span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>Rencana & realisasi</h3>
            <p className="muted small">
              Semua angka bisa diedit langsung — otomatis tersimpan di browser ini.
            </p>
          </div>
          <label className="rate">
            <span>1 CNY =</span>
            <input
              type="number"
              value={rate}
              min="1"
              step="10"
              onChange={(e) => setRate(Number(e.target.value) || 1)}
            />
            <span>IDR</span>
          </label>
        </div>

        <div className="budget-table">
          <div className="bt-head">
            <span>Kategori</span>
            <span>Estimasi (¥)</span>
            <span>Terpakai (¥)</span>
            <span>Selisih</span>
          </div>
          {plan.map((p) => {
            const act = Number(actual[p.id] || 0)
            const diff = Number(p.amount || 0) - act
            return (
              <div className="bt-row" key={p.id}>
                <div className="bt-name">
                  <strong>{p.label}</strong>
                  <span className="muted tiny">
                    {p.unit} · {p.note}
                  </span>
                </div>
                <input
                  type="number"
                  className="cell-input"
                  value={p.amount}
                  min="0"
                  step="10"
                  onChange={(e) => updateAmount(p.id, e.target.value)}
                />
                <input
                  type="number"
                  className="cell-input"
                  placeholder="0"
                  value={actual[p.id] ?? ''}
                  min="0"
                  onChange={(e) => setActual({ ...actual, [p.id]: e.target.value })}
                />
                <span className={`bt-diff ${diff < 0 ? 'over' : ''}`}>
                  {act ? (diff >= 0 ? `+${rupiah(diff)}` : `−${rupiah(Math.abs(diff))}`) : '—'}
                </span>
              </div>
            )
          })}
          <div className="bt-row total">
            <div className="bt-name">
              <strong>Total</strong>
            </div>
            <span>¥{rupiah(totalCny)}</span>
            <span>¥{rupiah(totalActual)}</span>
            <span className={`bt-diff ${totalActual > totalCny ? 'over' : ''}`}>
              {totalActual ? (totalCny - totalActual >= 0 ? `+${rupiah(totalCny - totalActual)}` : `−${rupiah(totalActual - totalCny)}`) : '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>Estimasi per hari</h3>
            <p className="muted small">Tiket atraksi + makan + transport (penginapan dihitung terpisah).</p>
          </div>
        </div>
        <div className="bars">
          {perDay.map((d) => (
            <div className="bar-row" key={d.id}>
              <span className="bar-label">H{d.n}</span>
              <span className="bar-track">
                <span className="bar-fill" style={{ width: `${(d.amount / maxDay) * 100}%` }} />
              </span>
              <span className="bar-value">¥{rupiah(d.amount)}</span>
            </div>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>
          Hari 6 paling berat karena tiket Chimelong (±¥400). Sisakan buffer 10–15% untuk harga tiket yang berubah.
        </p>
      </div>

      <p className="disclaimer">
        <Icon name="info" size={13} /> Angka di atas asumsi kasar per grup 2 orang, bukan harga resmi.
        Cek ulang harga tiket di Trip.com / Klook sebelum berangkat.
      </p>
    </div>
  )
}