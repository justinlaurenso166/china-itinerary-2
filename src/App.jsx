import { useEffect, useMemo, useState } from 'react'
import { trip, days, budgetPlan } from './data/trip'
import { useStored, formatDateId, dayDiff, rupiah } from './lib/utils'
import { downloadIcs } from './lib/ics'
import Icon from './components/Icon'
import Itinerary from './components/Itinerary'
import Routes from './components/Routes'
import MapView from './components/MapView'
import Budget from './components/Budget'
import Checklist from './components/Checklist'
import Info from './components/Info'

const TABS = [
  { id: 'itinerary', label: 'Itinerary', icon: 'calendar' },
  { id: 'rute', label: 'Rute', icon: 'train' },
  { id: 'peta', label: 'Peta', icon: 'pin' },
  { id: 'budget', label: 'Budget', icon: 'wallet' },
  { id: 'checklist', label: 'Checklist', icon: 'check' },
  { id: 'info', label: 'Info', icon: 'info' },
]

function todayIso() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function timeValue(t) {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec((t || '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : 24 * 60 + 1
}

export default function App() {
  const hashTab = window.location.hash.replace('#', '')
  const [tab, setTab] = useStored('tab', TABS.some((t) => t.id === hashTab) ? hashTab : 'itinerary')
  const [selectedDay, setSelectedDay] = useStored('day', 'd1')
  const [theme, setTheme] = useStored(
    'theme',
    new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light'
  )
  const [done, setDone] = useStored('done', {})
  const [notes, setNotes] = useStored('notes', {})
  const [custom, setCustom] = useStored('custom', {})
  const [edits, setEdits] = useStored('edits', {})
  const [hidden, setHidden] = useStored('hidden', [])
  const [dayEdits, setDayEdits] = useStored('dayEdits', {})
  const [checked, setChecked] = useStored('checked', {})
  const [extra, setExtra] = useStored('extra', [])
  const [plan, setPlan] = useStored('plan', budgetPlan)
  const [rate, setRate] = useStored('rate', 2300)
  const [actual, setActual] = useStored('actual', {})
  const [details, setDetails] = useStored('details', { travelers: 2 })
  const [filters, setFilters] = useState({ q: '', cat: 'all', city: 'all' })
  const [toast, setToast] = useState('')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    try {
      history.replaceState(null, '', '#' + tab)
    } catch {
      /* abaikan */
    }
  }, [tab])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(t)
  }, [toast])

  // Gabungkan itinerary asli + perubahan pengguna (edit, hapus, tambah)
  const allDays = useMemo(() => {
    const norm = (i) => ({
      ...i,
      time: i.time || '',
      zh: i.zh || '',
      duration: i.duration || '',
      transport: i.transport || '',
      note: i.note || '',
      map: i.map || '',
    })
    return days.map((d) => {
      const base = d.items
        .filter((i) => !hidden.includes(i.id))
        .map((i) => norm({ ...i, ...(edits[i.id] || {}) }))
      const extraItems = (custom[d.id] || []).map((i) => norm({ ...i, ...(edits[i.id] || {}) }))
      const items = [...base, ...extraItems].sort((a, b) => timeValue(a.time) - timeValue(b.time))
      return { ...d, ...(dayEdits[d.id] || {}), items }
    })
  }, [edits, hidden, custom, dayEdits])

  const today = todayIso()
  const toStart = dayDiff(today, trip.startDate)
  const dayIndex = dayDiff(trip.startDate, today) + 1
  const inTrip = dayIndex >= 1 && dayIndex <= 9

  const allItems = useMemo(() => allDays.flatMap((d) => d.items), [allDays])
  const doneCount = allItems.filter((i) => done[i.id]).length
  const progress = allItems.length ? Math.round((doneCount / allItems.length) * 100) : 0

  const dayStats = useMemo(() => {
    const out = {}
    allDays.forEach((d) => {
      out[d.id] = { total: d.items.length, done: d.items.filter((i) => done[i.id]).length }
    })
    return out
  }, [allDays, done])

  const totalCny = plan.reduce((s, p) => s + Number(p.amount || 0), 0)

  function toggleDone(id) {
    setDone({ ...done, [id]: !done[id] })
  }

  function saveItem(dayId, patch, existing) {
    if (existing) {
      setEdits({ ...edits, [existing.id]: patch })
      return
    }
    const newItem = { id: `${dayId}-c${Date.now()}`, custom: true, minutes: 60, ...patch }
    setCustom({ ...custom, [dayId]: [...(custom[dayId] || []), newItem] })
  }

  function deleteItem(id) {
    const isCustom = Object.values(custom).some((list) => list.some((i) => i.id === id))
    if (isCustom) {
      const next = {}
      Object.keys(custom).forEach((k) => {
        next[k] = custom[k].filter((i) => i.id !== id)
      })
      setCustom(next)
    } else {
      setHidden([...new Set([...hidden, id])])
    }
    const e = { ...edits }
    delete e[id]
    setEdits(e)
  }

  function saveDay(dayId, patch) {
    setDayEdits({ ...dayEdits, [dayId]: { ...(dayEdits[dayId] || {}), ...patch } })
  }

  function resetItinerary() {
    if (!window.confirm('Kembalikan itinerary ke versi awal? Semua edit, tambahan, dan penghapusan akan hilang.'))
      return
    setEdits({})
    setHidden([])
    setCustom({})
    setDayEdits({})
    setNotes({})
    setDone({})
    setToast('Itinerary dikembalikan ke versi awal.')
  }

  function exportIcs() {
    downloadIcs(allDays)
    setToast('File .ics diunduh — impor ke Google Calendar atau Apple Calendar.')
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="globe" size={18} />
          </span>
          <div>
            <strong>Jalan China</strong>
            <span className="brand-sub">planner pribadi</span>
          </div>
        </div>

        <div className="side-card">
          <span className="side-label">Perjalanan</span>
          <h2>{trip.title}</h2>
          <p className="side-dates">
            {formatDateId(trip.startDate, { year: 'numeric' })} – {formatDateId(trip.endDate)}
          </p>
          <div className="side-progress">
            <div className="sp-top">
              <span>
                {doneCount} / {allItems.length} selesai
              </span>
              <strong>{progress}%</strong>
            </div>
            <div className="sp-bar">
              <span style={{ width: progress + '%' }} />
            </div>
          </div>
        </div>

        <nav className="side-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
            >
              <Icon name={t.icon} size={16} />
              {t.label}
            </button>
          ))}
        </nav>

        <div className="side-cities">
          <span className="side-label">Urutan kota</span>
          <ul>
            <li>
              <i style={{ background: '#2f6fe0' }} /> Shenzhen <em>26–28 Mar</em>
            </li>
            <li>
              <i style={{ background: '#d1495b' }} /> Guangzhou <em>28–30 Mar</em>
            </li>
            <li>
              <i style={{ background: '#c47b13' }} /> Foshan <em>30 Mar</em>
            </li>
            <li>
              <i style={{ background: '#0f766e' }} /> Zhuhai <em>31 Mar–3 Apr</em>
            </li>
            <li>
              <i style={{ background: '#7551c9' }} /> Zhongshan <em>2 Apr</em>
            </li>
          </ul>
        </div>

        <div className="side-tips">
          <span className="side-label">Ingat</span>
          <ul>
            <li>Paspor asli untuk semua kereta</li>
            <li>Alipay untuk bayar & pesan DiDi</li>
            <li>Hindari jam sibuk 07.30 & 17.30</li>
          </ul>
        </div>

        <div className="side-foot">
          <div className="mini-stat">
            <span>Estimasi</span>
            <strong>¥{rupiah(totalCny)}</strong>
            <em>≈ Rp {rupiah(totalCny * rate)}</em>
          </div>
          <button type="button" className="btn ghost sm full" onClick={exportIcs}>
            <Icon name="download" size={14} /> Ekspor .ics
          </button>
          <button
            type="button"
            className="btn ghost sm full"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
            {theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-brand">Jalan China</div>
          <div className="topbar-title">
            <Icon name="calendar" size={16} />
            <span>{TABS.find((t) => t.id === tab)?.label}</span>
          </div>
          <div className="topbar-actions">
            <button type="button" className="btn-icon" onClick={exportIcs} title="Ekspor .ics">
              <Icon name="download" size={16} />
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              title="Ganti tema"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
            </button>
          </div>
        </header>

        <div className="content">
          <section className="hero">
            <div className="hero-main">
              <span className="eyebrow">26 Maret – 3 April 2027</span>
              <h1>
                {trip.title}
                <span className="hero-cn">中国行</span>
              </h1>
              <p className="hero-sub">{trip.subtitle}</p>
              <div className="hero-badges">
                <span>
                  <Icon name="calendar" size={13} /> 9 hari
                </span>
                <span>
                  <Icon name="pin" size={13} /> 5 kota
                </span>
                <span>
                  <Icon name="train" size={13} /> 4 kereta
                </span>
                <span>
                  <Icon name="car" size={13} /> mobil harian
                </span>
              </div>
            </div>

            <div className="countdown">
              <span className="cd-label">{inTrip ? 'Sedang di China' : 'Hitung mundur'}</span>
              <strong className="cd-num">{inTrip ? `Hari ${dayIndex}` : Math.max(toStart, 0)}</strong>
              <span className="cd-sub">
                {inTrip
                  ? 'selamat menikmati perjalanan'
                  : toStart > 0
                  ? 'hari lagi ke keberangkatan'
                  : 'perjalanan sudah lewat'}
              </span>
            </div>
          </section>

          {tab === 'itinerary' && (
            <Itinerary
              allDays={allDays}
              selectedDay={selectedDay}
              setSelectedDay={setSelectedDay}
              done={done}
              onToggle={toggleDone}
              notes={notes}
              setNotes={setNotes}
              dayStats={dayStats}
              onSaveItem={saveItem}
              onDeleteItem={deleteItem}
              onSaveDay={saveDay}
              filters={filters}
              setFilters={setFilters}
            />
          )}
          {tab === 'rute' && <Routes />}
          {tab === 'peta' && <MapView allDays={allDays} />}
          {tab === 'budget' && (
            <Budget
              days={allDays}
              travelers={details.travelers}
              plan={plan}
              setPlan={setPlan}
              rate={rate}
              setRate={setRate}
              actual={actual}
              setActual={setActual}
            />
          )}
          {tab === 'checklist' && (
            <Checklist
              checked={checked}
              setChecked={setChecked}
              extra={extra}
              setExtra={setExtra}
              onReset={() => setChecked({})}
            />
          )}
          {tab === 'info' && (
            <Info
              details={details}
              setDetails={setDetails}
              onExport={exportIcs}
              onPrint={() => window.print()}
              onReset={resetItinerary}
            />
          )}

          <footer className="foot">
            <span>Dibuat untuk perjalanan 26 Mar – 3 Apr 2027.</span>
            <span>Semua perubahan tersimpan otomatis di browser ini.</span>
          </footer>
        </div>
      </main>

      <nav className="mobile-nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'active' : ''}
            onClick={() => {
              setTab(t.id)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <Icon name={t.icon} size={19} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}