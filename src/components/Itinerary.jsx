import { useEffect, useMemo, useState } from "react";
import { categories, trip } from "../data/trip";
import Icon from "./Icon";
import ItemEditor from "./ItemEditor";
import Lightbox from "./Lightbox";
import { formatDateId, shortDate, yuan } from "../lib/utils";

const mapLink = (place) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
const amapLink = (place) =>
  `https://uri.amap.com/search?keyword=${encodeURIComponent(place)}`;
const wgs84ToGcj02 = (lat, lng) => {
  const a = 6378245.0,
    ee = 0.00669342162296594323;
  const transformLat = (x, y) =>
    -100 +
    2 * x +
    3 * y +
    0.2 * y * y +
    0.1 * x * y +
    0.2 * Math.sqrt(Math.abs(x)) +
    ((20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2) /
      3 +
    ((20 * Math.sin(y * Math.PI) + 40 * Math.sin((y / 3) * Math.PI)) * 2) / 3 +
    ((160 * Math.sin((y / 12) * Math.PI) + 320 * Math.sin((y * Math.PI) / 30)) *
      2) /
      3;
  const transformLng = (x, y) =>
    300 +
    x +
    2 * y +
    0.1 * x * x +
    0.1 * x * y +
    0.1 * Math.sqrt(Math.abs(x)) +
    ((20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2) /
      3 +
    ((20 * Math.sin(x * Math.PI) + 40 * Math.sin((x / 3) * Math.PI)) * 2) / 3 +
    ((150 * Math.sin((x / 12) * Math.PI) + 300 * Math.sin((x / 30) * Math.PI)) *
      2) /
      3;
  if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271)
    return [lat, lng];
  let dLat = transformLat(lng - 105, lat - 35),
    dLng = transformLng(lng - 105, lat - 35);
  const rad = (lat / 180) * Math.PI,
    magic = Math.sin(rad);
  const mm = 1 - ee * magic * magic;
  const sqrt = Math.sqrt(mm);
  dLat = (dLat * 180) / (((a * (1 - ee)) / (mm * sqrt)) * Math.PI);
  dLng = (dLng * 180) / ((a / sqrt) * Math.cos(rad) * Math.PI);
  return [lat + dLat, lng + dLng];
};
const amapNav = (from, to, mode = "car") => {
  if (
    !from ||
    !to ||
    typeof from.lat !== "number" ||
    typeof to.lat !== "number"
  )
    return "";
  const [flat, flng] = wgs84ToGcj02(from.lat, from.lng);
  const [tlat, tlng] = wgs84ToGcj02(to.lat, to.lng);
  return `https://uri.amap.com/navigation?from=${flng},${flat},${encodeURIComponent(from.title)}&to=${tlng},${tlat},${encodeURIComponent(to.title)}&mode=${mode}&policy=1&coordinate=gaode&callnative=0`;
};
const directKm = (a, b) => {
  if (!a || !b || typeof a.lat !== "number" || typeof b.lat !== "number")
    return null;
  const r = Math.PI / 180,
    dLat = (b.lat - a.lat) * r,
    dLng = (b.lng - a.lng) * r;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

function Item({ item, previous, done, onToggle, onEdit, onDelete }) {
  const cat = categories[item.cat] || categories.free;
  const [open, setOpen] = useState(false);
  const [lb, setLb] = useState(null);

  // Foto pose (upload beberapa) dipisah dari foto tempat (satu tautan/unggahan)
  const poseItems = (item.photos || []).map((src, i) => ({
    src,
    caption: `Foto pose ${i + 1} · ${item.title}`,
  }));
  const placeItems = item.photo
    ? [{ src: item.photo, caption: `Foto tempat · ${item.title}` }]
    : [];

  return (
    <article className={`item ${done ? "is-done" : ""}`}>
      <div className="item-time">
        <span className="t">{item.time || "—"}</span>
        {item.duration && <span className="d">{item.duration}</span>}
      </div>

      <div className="item-rail">
        <span className="dot" style={{ "--c": cat.color }}>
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
              <span className="chip chip-cat" style={{ "--c": cat.color }}>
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
              className={`btn-check ${done ? "on" : ""}`}
              onClick={() => onToggle(item.id)}
              aria-label={done ? "Batalkan selesai" : "Tandai selesai"}
              title={done ? "Batalkan selesai" : "Tandai selesai"}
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
                if (window.confirm(`Hapus "${item.title}" dari itinerary?`))
                  onDelete(item.id);
              }}
              aria-label="Hapus aktivitas"
              title="Hapus aktivitas"
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        </div>

        {poseItems.length > 0 && (
          <div className="photo-group">
            <div className="photo-group-title">
              <Icon name="camera" size={13} />
              <span>Foto pose</span>
              <span className="photo-count">{poseItems.length}</span>
            </div>
            <div className="photo-grid">
              {poseItems.map((p, i) => (
                <button
                  type="button"
                  className="photo-thumb"
                  key={`${item.id}-pose-${i}`}
                  onClick={() => setLb({ group: "pose", index: i })}
                  aria-label={`Lihat foto pose ${i + 1}`}
                  title="Klik untuk pratinjau penuh"
                >
                  <img src={p.src} alt={p.caption} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}

        {placeItems.length > 0 && (
          <div className="photo-group">
            <div className="photo-group-title">
              <Icon name="pin" size={13} />
              <span>Foto tempat</span>
            </div>
            <div className="photo-grid place">
              {placeItems.map((p, i) => (
                <button
                  type="button"
                  className="photo-thumb"
                  key={`${item.id}-place-${i}`}
                  onClick={() => setLb({ group: "place", index: i })}
                  aria-label="Lihat foto tempat"
                  title="Klik untuk pratinjau penuh"
                >
                  <img src={p.src} alt={p.caption} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}

        {lb && (
          <Lightbox
            items={lb.group === "pose" ? poseItems : placeItems}
            startIndex={lb.index}
            title={item.title}
            onClose={() => setLb(null)}
          />
        )}
        {item.note && (
          <p className={`item-note ${open ? "open" : ""}`}>{item.note}</p>
        )}

        {previous && amapNav(previous, item) && (
          <div className="item-route-hint">
            <span>
              {directKm(previous, item)?.toFixed(1)} km garis lurus dari titik
              sebelumnya
            </span>
            <a
              className="link"
              href={amapNav(previous, item, "car")}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="car" size={13} /> Mobil / DiDi
            </a>
            <a
              className="link"
              href={amapNav(previous, item, "bus")}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="train" size={13} /> Transportasi umum
            </a>
            <a
              className="link"
              href={amapNav(previous, item, "walk")}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="footprints" size={13} /> Jalan kaki
            </a>
            <small>
              Jarak garis lurus bukan jarak jalan. Buka Amap untuk estimasi
              jarak, waktu, dan rute aktual sesuai kondisi saat itu.
            </small>
          </div>
        )}
        <div className="item-foot">
          {item.map ? (
            <>
              <a
                className="link"
                href={mapLink(item.map)}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="pin" size={13} /> Google Maps
              </a>
              <a
                className="link subtle"
                href={amapLink(item.map)}
                target="_blank"
                rel="noreferrer"
              >
                Amap <Icon name="external" size={11} />
              </a>
            </>
          ) : (
            <span className="muted tiny">Tanpa lokasi</span>
          )}
        </div>
      </div>
    </article>
  );
}

function DayEditor({ open, day, onClose, onSave, onDeleteDay }) {
  const [form, setForm] = useState({
    headline: "",
    weather: "",
    city: "shenzhen",
    date: "",
  });

  useEffect(() => {
    if (open && day)
      setForm({
        headline: day.headline,
        weather: day.weather || "",
        city: day.city,
        date: day.date,
      });
  }, [open, day]);

  if (!open || !day) return null;

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="sheet narrow"
        role="dialog"
        aria-modal="true"
        aria-label="Edit hari"
      >
        <div className="sheet-head">
          <div>
            <span className="sheet-eyebrow">Hari {day.n}</span>
            <h3>Edit judul & kota</h3>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Tutup"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
        <form
          className="sheet-body"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(day.id, form);
          }}
        >
          <label className="field">
            <span>Tanggal</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </label>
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
            <select
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            >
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
  );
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
  onDeleteDay,
  onSwapDay,
  canMoveUp,
  canMoveDown,
}) {
  const city = trip.cities.find((c) => c.id === day.city);
  const cityTo = trip.cities.find((c) => c.id === day.cityTo);
  const total = day.items.length;
  const finished = day.items.filter((i) => done[i.id]).length;
  const pct = total ? Math.round((finished / total) * 100) : 0;

  return (
    <section className="day" id={day.id}>
      <header className="day-head">
        <div className="day-badge" style={{ "--c": city?.color }}>
          <span className="n">Hari</span>
          <span className="num">{day.n}</span>
        </div>
        <div className="day-info">
          <div className="day-meta">
            <span className="day-date">
              {day.weekday}, {formatDateId(day.date)}
            </span>
            <span className="city-pill" style={{ "--c": city?.color }}>
              {city?.name} {city?.zh}
            </span>
            {cityTo && (
              <>
                <Icon name="arrow" size={13} className="arrow-sep" />
                <span className="city-pill" style={{ "--c": cityTo.color }}>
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
                <span style={{ width: pct + "%" }} />
              </span>
              {finished}/{total}
            </span>
          </div>
        </div>
        <div className="day-head-actions">
          <button
            type="button"
            className="btn-icon sm day-move"
            onClick={() => onSwapDay(day.id, -1)}
            disabled={!canMoveUp}
            title="Tukar dengan hari sebelumnya"
            aria-label="Tukar dengan hari sebelumnya"
          >
            <Icon name="chevron-up" size={15} />
          </button>
          <button
            type="button"
            className="btn-icon sm day-move"
            onClick={() => onSwapDay(day.id, 1)}
            disabled={!canMoveDown}
            title="Tukar dengan hari berikutnya"
            aria-label="Tukar dengan hari berikutnya"
          >
            <Icon name="chevron-down" size={15} />
          </button>
          {day.custom && (
            <button
              type="button"
              className="btn-icon sm danger"
              onClick={() => onDeleteDay(day.id)}
              title="Hapus hari tambahan"
            >
              <Icon name="trash" size={14} />
            </button>
          )}
          <button
            type="button"
            className="btn-icon sm day-edit"
            onClick={() => onEditDay(day)}
            title="Edit hari"
          >
            <Icon name="pencil" size={14} />
          </button>
        </div>
      </header>

      <div className="timeline">
        {day.items.map((item, index) => (
          <Item
            key={item.id}
            item={item}
            previous={day.items
              .slice(0, index)
              .reverse()
              .find(
                (x) => typeof x.lat === "number" && typeof x.lng === "number",
              )}
            done={!!done[item.id]}
            onToggle={onToggle}
            onEdit={onEditItem}
            onDelete={onDeleteItem}
          />
        ))}
        {day.items.length === 0 && (
          <p className="empty">
            Belum ada aktivitas. Tambahkan lewat tombol di bawah.
          </p>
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
          value={notes[day.id] || ""}
          onChange={(e) => setNotes({ ...notes, [day.id]: e.target.value })}
        />
      </div>

      <button
        type="button"
        className="add-trigger"
        onClick={() => onAddItem(day)}
      >
        <Icon name="plus" size={14} /> Tambah aktivitas ke hari ini
      </button>
    </section>
  );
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
  onAddDay,
  onDeleteDay,
  onSwapDay,
}) {
  const { q, cat, city } = filters;
  const [editor, setEditor] = useState({
    open: false,
    mode: "add",
    dayId: null,
    item: null,
  });
  const [dayEditor, setDayEditor] = useState({ open: false, dayId: null });

  const filteredDays = useMemo(() => {
    const term = q.trim().toLowerCase();
    return allDays
      .filter((d) =>
        city === "all" ? true : d.city === city || d.cityFrom === city,
      )
      .map((d) => {
        const hit = d.items.filter((i) => {
          const matchCat = cat === "all" || i.cat === cat;
          const matchQ =
            !term ||
            `${i.title} ${i.zh || ""} ${i.note || ""} ${i.map || ""}`
              .toLowerCase()
              .includes(term);
          return matchCat && matchQ;
        });
        return { ...d, hit };
      });
  }, [allDays, q, cat, city]);

  const filtered = q.trim() !== "" || cat !== "all";
  const showcase = (
    selectedDay === "all"
      ? filteredDays
      : filteredDays.filter((d) => d.id === selectedDay)
  ).map((d) => (filtered ? { ...d, items: d.hit } : d));

  const editorDay = allDays.find((d) => d.id === editor.dayId) || null;

  function openAdd(day) {
    setEditor({ open: true, mode: "add", dayId: day.id, item: null });
  }
  function openEdit(item) {
    const day = allDays.find((d) => d.items.some((i) => i.id === item.id));
    setEditor({ open: true, mode: "edit", dayId: day?.id, item });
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
              onClick={() => setFilters({ ...filters, q: "" })}
              aria-label="Hapus pencarian"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
        <div className="filter-row">
          <select
            value={city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          >
            <option value="all">Semua kota</option>
            {trip.cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={cat}
            onChange={(e) => setFilters({ ...filters, cat: e.target.value })}
          >
            <option value="all">Semua kategori</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          {(q || city !== "all" || cat !== "all") && (
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => setFilters({ q: "", cat: "all", city: "all" })}
            >
              <Icon name="x" size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="daynav" role="tablist" aria-label="Pilih hari">
        <button
          type="button"
          className={`daychip ${selectedDay === "all" ? "active" : ""}`}
          onClick={() => setSelectedDay("all")}
        >
          <span className="dc-top">Semua</span>
          <span className="dc-sub">{allDays.length} hari</span>
        </button>
        {allDays.map((d) => {
          const c = trip.cities.find((x) => x.id === d.city);
          const st = dayStats[d.id] || { total: 0, done: 0 };
          return (
            <button
              type="button"
              key={d.id}
              className={`daychip ${selectedDay === d.id ? "active" : ""}`}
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
                <span
                  style={{
                    width: `${st.total ? (st.done / st.total) * 100 : 0}%`,
                  }}
                />
              </span>
            </button>
          );
        })}
        <button
          type="button"
          className="daychip add-day-chip"
          onClick={onAddDay}
        >
          <span className="dc-top">
            <Icon name="plus" size={13} /> Tambah hari
          </span>
          <span className="dc-sub">Jadwal baru</span>
        </button>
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
          onDeleteDay={onDeleteDay}
          onSwapDay={onSwapDay}
          canMoveUp={allDays.findIndex((x) => x.id === d.id) > 0}
          canMoveDown={
            allDays.findIndex((x) => x.id === d.id) < allDays.length - 1
          }
        />
      ))}

      {showcase.length === 0 && (
        <p className="empty">Belum ada hari yang cocok.</p>
      )}

      <ItemEditor
        open={editor.open}
        mode={editor.mode}
        day={editorDay}
        item={editor.item}
        onClose={() => setEditor((s) => ({ ...s, open: false }))}
        onSave={(patch) => {
          onSaveItem(
            editor.dayId,
            patch,
            editor.mode === "edit" ? editor.item : null,
          );
          setEditor((s) => ({ ...s, open: false }));
        }}
        onDelete={() => {
          onDeleteItem(editor.item.id);
          setEditor((s) => ({ ...s, open: false }));
        }}
      />

      <DayEditor
        open={dayEditor.open}
        day={allDays.find((d) => d.id === dayEditor.dayId)}
        onClose={() => setDayEditor({ open: false, dayId: null })}
        onSave={(dayId, patch) => {
          onSaveDay(dayId, patch);
          setDayEditor({ open: false, dayId: null });
        }}
        onDeleteDay={onDeleteDay}
      />
    </div>
  );
}
