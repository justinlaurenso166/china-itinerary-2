import { useState } from 'react'
import { checklistGroups } from '../data/trip'
import Icon from './Icon'

export default function Checklist({ checked, setChecked, extra, setExtra, onReset }) {
  const [drafts, setDrafts] = useState({})
  const [openAdd, setOpenAdd] = useState(null)

  const allItems = [
    ...checklistGroups.flatMap((g) => g.items),
    ...extra.map((e) => ({ id: e.id, label: e.label, group: e.group })),
  ]
  const doneCount = allItems.filter((i) => checked[i.id]).length
  const pct = allItems.length ? Math.round((doneCount / allItems.length) * 100) : 0

  function addItem(groupId) {
    const label = (drafts[groupId] || '').trim()
    if (!label) return
    setExtra([...extra, { id: `x${Date.now()}`, group: groupId, label }])
    setDrafts({ ...drafts, [groupId]: '' })
    setOpenAdd(null)
  }

  return (
    <div className="view">
      <div className="panel progress-panel">
        <div className="progress-top">
          <div>
            <h3>Persiapan berangkat</h3>
            <p className="muted small">
              {doneCount} dari {allItems.length} item selesai
            </p>
          </div>
          <span className="pct">{pct}%</span>
        </div>
        <div className="progress-bar">
          <span style={{ width: pct + '%' }} />
        </div>
        <button type="button" className="btn ghost sm reset" onClick={onReset}>
          <Icon name="x" size={13} /> Reset checklist
        </button>
      </div>

      {checklistGroups.map((g) => {
        const items = [...g.items, ...extra.filter((e) => e.group === g.id)]
        const done = items.filter((i) => checked[i.id]).length
        return (
          <div className="panel check-group" key={g.id}>
            <div className="panel-head tight">
              <h3>
                <span className="group-icon">
                  <Icon name={g.icon} size={15} />
                </span>
                {g.title}
              </h3>
              <span className="badge-soft">
                {done}/{items.length}
              </span>
            </div>

            <ul className="check-list">
              {items.map((item) => {
                const on = !!checked[item.id]
                return (
                  <li key={item.id} className={on ? 'on' : ''}>
                    <label>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setChecked({ ...checked, [item.id]: !on })}
                      />
                      <span className="box">
                        <Icon name="check" size={12} strokeWidth={3} />
                      </span>
                      <span className="check-text">
                        {item.label}
                        {item.hint && <em>{item.hint}</em>}
                      </span>
                    </label>
                    {item.id.startsWith('x') && (
                      <button
                        type="button"
                        className="btn-icon danger"
                        onClick={() => setExtra(extra.filter((e) => e.id !== item.id))}
                        aria-label="Hapus item"
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>

            {openAdd === g.id ? (
              <div className="add-inline">
                <input
                  autoFocus
                  placeholder="Tambah item…"
                  value={drafts[g.id] || ''}
                  onChange={(e) => setDrafts({ ...drafts, [g.id]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addItem(g.id)
                    if (e.key === 'Escape') setOpenAdd(null)
                  }}
                />
                <button type="button" className="btn primary sm" onClick={() => addItem(g.id)}>
                  Tambah
                </button>
              </div>
            ) : (
              <button type="button" className="add-trigger small" onClick={() => setOpenAdd(g.id)}>
                <Icon name="plus" size={13} /> Tambah item
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}