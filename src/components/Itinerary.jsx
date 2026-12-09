import { useEffect, useMemo, useState } from 'react'
import { categories, trip } from '../data/trip'
import Icon from './Icon'
import ItemEditor from './ItemEditor'
import { formatDateId, shortDate, yuan } from '../lib/utils'

const mapLink = (place) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
const amapLink = (place) => `https://uri.amap.com/search?keyword=${encodeURIComponent(place)}`

function Item({ item, done, onToggle, onEdit, onDelete }) {
  const cat = categories[item.cat] || categories.free
  const [open, setOpen] = useState(false)

  return (
    <article className={`item ${done ? 'is-done' : ''}`}>
      <div className="item-time">
        <span className="t">{item.time || '—'}</span>
        {item.duration && <span className="d">{item.duration}</span>}
      </div>

      <div className="item-rail">
        <span className="dot" style={{ '--c': cat.color }}>
          <Icon name={cat.icon} size={13} />
        </span>
      </div>

      <div className="item-card">
        <div className="item-head">
          <div className="item-titles">
            <h4>
              {item.title}
              {item.zh && <span className="zh">{item.zh}</span>}
            </h4>
            <div className="item-chips">
              <span className="chip chip-cat" style={{ '--c': cat.color }}>
                {cat.label}
              </span>
              {item.transport && (
                <span className="chip">
                  <Icon name="car" size={12} /> {item.transport}
                </span>
              )}
              {item.cost ? (
                <span className="chip chip-money">
                  <Icon name="wallet" size={12} /> ±{yuan(item.cost)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="item-actions">
            <button
              type="button"
              className={`btn-check ${done ? 'on' : ''}`}
              onClick={() => onToggle(item.id)}
              aria-label={done ? 'Batalkan selesai' : 'Tandai selesai'}
              title={done ? 'Batalkan selesai' : 'Tandai selesai'}
            >
              <Icon name="check" size={14} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              className="btn-icon sm"
              onClick={() => onEdit(item)}
              aria-label="Edit aktivitas"
              title="Edit aktivitas"
            >
              <Icon name="pencil" size={14} />
            </button>
            <button
              type="button"
              className="btn-icon sm danger"
              onClick={() => {
                if (window.confirm(`Hapus "${item.title}" dari itinerary?`)) onDelete(item.id)
              }}
              aria-label="Hapus aktivitas"
              title="Hapus aktivitas"
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        </div>

        {item.note && <p className={`item-note ${open ? 'open' : ''}`}>{item.note}</p>}

        <div className="item-foot">
          {item.map ? (
            <>
              <a className="link" href={mapLink(item.map)} target="_blank" rel="noreferrer">
                <Icon name="pin" size={13} /> Google Maps
              </a>
              <a className="link subtle" href={amapLink(item.map)} target="_blank" rel="noreferrer">
                Amap <Icon name="external" size={11} />
              </a>
            </>
          ) : (
            <span className="muted tiny">Tanpa lokasi</span>
          )}
          {item.note && item.note.length > 110 && (
            <button type="button" className="link toggle" onClick={() => setOpen((v) => !v)}>
              {open ? 'Ringkas' : 'Baca tips'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function DayEditor({ open, day, onClose, onSave }) {
  const [form, setForm] = useState({ headline: '', weather: '', city: 'shenzhen' })

  useEffect(() => {
    if (open && day) setForm({ headline: day.headline, weather: day.weather || '', city: day.city })
  }, [open, day])

  if (!open || !day) return null

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet narrow" role="dialog" aria-modal="true" aria-label="Edit hari">
        <div className="sheet-head">
          <div>
            <span className="sheet-eyebrow">Hari {day.n}</span>
            <h3>Edit judul & kota</h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Tutup">
            <Icon name="x" size={16} />
          </button>
        </div>
        <form
          className="sheet-body"
          onSubmit={(e) => {
            e.preventDefault()
            onSave(day.id, form)
          }}
        >
          <label className="field">
            <span>Judul hari</span>
            <input
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              placeholder="Contoh: Sehari penuh di Shenzhen"
            />
          </label>
          <label className="field">
            <span>Cuaca / catatan singkat</span>
            <input
              value={form.weather}
              onChange={(e) => setForm({ ...form, weather: e.target.value })}
              placeholder="±21–27 °C · lembap"
            />
          </label>
          <label className="field">
            <span>Kota</span>
            <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
              {trip.cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="sheet-actions">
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

function DayBlock({
  day,
  done,
  onToggle,
  notes,
  setNotes,
  onEditItem,
  onDeleteItem,
  onAddItem,
  onEditDay,
}) {
  const city = trip.cities.find((c) => c.id === day.city)
  const cityTo = trip.cities.find((c) => c.id === day.cityTo)
  const total = day.items.length
  const finished = day.items.filter((i) => done[i.id]).length
  const pct = total ? Math.round((finished / total) * 100) : 0

  return (
    <section className="day" id={day.id}>
      <header className="day-head">
        <div className="day-badge" style={{ '--c': city?.color }}>
          <span className="n">Hari</span>
          <span className="num">{day.n}</span>
        </div>
        <div className="day-info">
          <div className="day-meta">
            <span className="day-date">
              {day.weekday}, {formatDateId(day.date)}
            </span>
            <span className="city-pill" style={{ '--c': city?.color }}>
              {city?.name} {city?.zh}
            </span>
            {cityTo && (
              <>
                <Icon name="arrow" size={13} className="arrow-sep" />
                <span className="city-pill" style={{ '--c': cityTo.color }}>
                  {cityTo.name} {cityTo.zh}
                </span>
              </>
            )}
          </div>
          <h3>{day.headline}</h3>
          <div className="day-sub">
            <span>
              <Icon name="umbrella" size={13} /> {day.weather}
            </span>
            <span>
              <Icon name="list" size={13} /> {total} aktivitas
            </span>
            <span className="day-progress">
              <span className="bar">
                <span style={{ width: pct + '%' }} />
              </span>
              {finished}/{total}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn-icon sm day-edit"
          onClick={() => onEditDay(day)}
          title="Edit hari"
        >
          <Icon name="pencil" size={14} />
        </button>
      </header>

      <div className="timeline">
        {day.items.map((item) => (
          <Item
            key={item.id}
            item={item}
            done={!!done[item.id]}
            onToggle={onToggle}
            onEdit={onEditItem}
            onDelete={onDeleteItem}
          />
        ))}
        {day.items.length === 0 && (
          <p className="empty">Belum ada aktivitas. Tambahkan lewat tombol di bawah.</p>
        )}
      </div>

      <div className="day-notes">
        <label htmlFor={`note-${day.id}`}>
          <Icon name="bookmark" size={14} /> Catatan hari ini
        </label>
        <textarea
          id={`note-${day.id}`}
          rows={2}
          placeholder="Contoh: beli tiket kereta jam 08.28, minta kamar lantai tinggi…"
          value={notes[day.id] || ''}
          onChange={(e) => setNotes({ ...notes, [day.id]: e.target.value })}
        />
      </div>

      <button type="button" className="add-trigger" onClick={() => onAddItem(day)}>
        <Icon name="plus" size={14} /> Tambah aktivitas ke hari ini
      </button>
    </section>
  )
}

export default function Itinerary({
  allDays,
  selectedDay,
  setSelectedDay,
  done,
  onToggle,
  notes,
  setNotes,
  dayStats,
  onSaveItem,
  onDeleteItem,
  onSaveDay,
  filters,
  setFilters,
}) {
  const { q, cat, city } = filters
  const [editor, setEditor] = useState({ open: false, mode: 'add', dayId: null, item: null })
  const [dayEditor, setDayEditor] = useState({ open: false, dayId: null })

  const filteredDays = useMemo(() => {
    const term = q.trim().toLowerCase()
    return allDays
      .filter((d) => (city === 'all' ? true : d.city === city || d.cityFrom === city))
      .map((d) => {
        const hit = d.items.filter((i) => {
          const matchCat = cat === 'all' || i.cat === cat
          const matchQ =
            !term ||
            `${i.title} ${i.zh || ''} ${i.note || ''} ${i.map || ''}`.toLowerCase().includes(term)
          return matchCat && matchQ
        })
        return { ...d, hit }
      })
  }, [allDays, q, cat, city])

  const filtered = q.trim() !== '' || cat !== 'all'
  const showcase = (selectedDay === 'all'
    ? filteredDays
    : filteredDays.filter((d) => d.id === selectedDay)
  ).map((d) => (filtered ? { ...d, items: d.hit } : d))

  const editorDay = allDays.find((d) => d.id === editor.dayId) || null

  function openAdd(day) {
    setEditor({ open: true, mode: 'add', dayId: day.id, item: null })
  }
  function openEdit(item) {
    const day = allDays.find((d) => d.items.some((i) => i.id === item.id))
    setEditor({ open: true, mode: 'edit', dayId: day?.id, item })
  }

  return (
    <div className="view">
      <div className="filters">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            placeholder="Cari tempat, kegiatan, atau tips…"
            value={q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
          {q && (
            <button
              type="button"
              onClick={() => setFilters({ ...filters, q: '' })}
              aria-label="Hapus pencarian"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
        <div className="filter-row">
          <select value={city} onChange={(e) => setFilters({ ...filters, city: e.target.value })}>
            <option value="all">Semua kota</option>
            {trip.cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select value={cat} onChange={(e) => setFilters({ ...filters, cat: e.target.value })}>
            <option value="all">Semua kategori</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          {(q || city !== 'all' || cat !== 'all') && (
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => setFilters({ q: '', cat: 'all', city: 'all' })}
            >
              <Icon name="x" size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="daynav" role="tablist" aria-label="Pilih hari">
        <button
          type="button"
          className={`daychip ${selectedDay === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedDay('all')}
        >
          <span className="dc-top">Semua</span>
          <span className="dc-sub">9 hari</span>
        </button>
        {allDays.map((d) => {
          const c = trip.cities.find((x) => x.id === d.city)
          const st = dayStats[d.id] || { total: 0, done: 0 }
          return (
            <button
              type="button"
              key={d.id}
              className={`daychip ${selectedDay === d.id ? 'active' : ''}`}
              onClick={() => setSelectedDay(d.id)}
            >
              <span className="dc-top">
                <i style={{ background: c?.color }} />
                Hari {d.n}
              </span>
              <span className="dc-sub">
                {shortDate(d.date)} · {c?.name}
              </span>
              <span className="dc-bar">
                <span style={{ width: `${st.total ? (st.done / st.total) * 100 : 0}%` }} />
              </span>
            </button>
          )
        })}
      </div>

      {showcase.map((d) => (
        <DayBlock
          key={d.id}
          day={d}
          done={done}
          onToggle={onToggle}
          notes={notes}
          setNotes={setNotes}
          onEditItem={openEdit}
          onDeleteItem={onDeleteItem}
          onAddItem={openAdd}
          onEditDay={(day) => setDayEditor({ open: true, dayId: day.id })}
        />
      ))}

      {showcase.length === 0 && <p className="empty">Belum ada hari yang cocok.</p>}

      <ItemEditor
        open={editor.open}
        mode={editor.mode}
        day={editorDay}
        item={editor.item}
        onClose={() => setEditor((s) => ({ ...s, open: false }))}
        onSave={(patch) => {
          onSaveItem(editor.dayId, patch, editor.mode === 'edit' ? editor.item : null)
          setEditor((s) => ({ ...s, open: false }))
        }}
        onDelete={() => {
          onDeleteItem(editor.item.id)
          setEditor((s) => ({ ...s, open: false }))
        }}
      />

      <DayEditor
        open={dayEditor.open}
        day={allDays.find((d) => d.id === dayEditor.dayId)}
        onClose={() => setDayEditor({ open: false, dayId: null })}
        onSave={(dayId, patch) => {
          onSaveDay(dayId, patch)
          setDayEditor({ open: false, dayId: null })
        }}
      />
    </div>
  )
}