import { useEffect, useMemo, useRef, useState } from "react";
import { trip, days, budgetPlan } from "./data/trip";
import { useStored, formatDateId, dayDiff, rupiah } from "./lib/utils";
import { downloadIcs } from "./lib/ics";
import {
  DEFAULT_TRIP_ID,
  fetchTrip,
  friendlyError,
  overwriteTrip,
  refreshSession,
  saveTrip,
  sessionExpiring,
  signIn,
  signOut,
} from "./lib/sync";
import { SYNC, SYNC_ENABLED } from "./config";
import Icon from "./components/Icon";
import Itinerary from "./components/Itinerary";
import Routes from "./components/Routes";
import MapView from "./components/MapView";
import Budget from "./components/Budget";
import Checklist from "./components/Checklist";
import Info from "./components/Info";
import Sync from "./components/Sync";

const TABS = [
  { id: "itinerary", label: "Itinerary", icon: "calendar" },
  { id: "rute", label: "Rute", icon: "train" },
  { id: "peta", label: "Peta", icon: "pin" },
  { id: "budget", label: "Budget", icon: "wallet" },
  { id: "checklist", label: "Checklist", icon: "check" },
  { id: "info", label: "Info", icon: "info" },
];

const DEFAULT_DETAILS = {
  travelers: 2,
  hotelShenzhen:
    "Silver Spring Hotel 银泉酒店 — Room 101, Building 11, Bagualing Industrial Zone, No. 4 Bagua 1st Road, Futian District, Shenzhen, Guangdong 518029 (check-in resmi 12.00)",
  arrival:
    "MH 522 Kuala Lumpur → Shenzhen: berangkat 25 Mar 20.10, tiba 26 Mar 00.15 (+1)",
};

function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function timeValue(t) {
  const m = /^(\d{1,2})[.:](\d{2})$/.exec((t || "").trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : 24 * 60 + 1;
}

const clock = (ts) =>
  new Date(ts || Date.now()).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

export default function App() {
  const hashTab = window.location.hash.replace("#", "");
  const [tab, setTab] = useStored(
    "tab",
    TABS.some((t) => t.id === hashTab) ? hashTab : "itinerary",
  );
  const [selectedDay, setSelectedDay] = useStored("day", "d1");
  const [theme, setTheme] = useStored(
    "theme",
    new URLSearchParams(window.location.search).get("theme") === "dark"
      ? "dark"
      : "light",
  );
  const [done, setDone] = useStored("done", {});
  const [notes, setNotes] = useStored("notes", {});
  const [custom, setCustom] = useStored("custom", {});
  const [edits, setEdits] = useStored("edits", {});
  const [hidden, setHidden] = useStored("hidden", []);
  const [dayEdits, setDayEdits] = useStored("dayEdits", {});
  const [customDays, setCustomDays] = useStored("customDays", []);
  const [dayOrder, setDayOrder] = useStored("dayOrder", []);
  const [checked, setChecked] = useStored("checked", {});
  const [extra, setExtra] = useStored("extra", []);
  const [plan, setPlan] = useStored("plan", budgetPlan);
  const [rate, setRate] = useStored("rate", 2300);
  const [actual, setActual] = useStored("actual", {});
  const [details, setDetails] = useStored("details", DEFAULT_DETAILS);
  const [filters, setFilters] = useState({ q: "", cat: "all", city: "all" });
  const [toast, setToast] = useState("");

  // ---------- sinkronisasi Supabase ----------
  const [session, setSession] = useStored("syncSession", null);
  const [syncMeta, setSyncMeta] = useStored("syncMeta", {
    version: 0,
    at: 0,
    by: "",
    dirty: false,
  });
  const [syncStatus, setSyncStatus] = useState(
    SYNC_ENABLED ? (session ? "idle" : "off") : "off",
  );
  const [syncMsg, setSyncMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const applying = useRef(false);
  const lastPushed = useRef("");
  const metaRef = useRef(syncMeta);
  metaRef.current = syncMeta;
  const sessRef = useRef(session);
  sessRef.current = session;
  const cfgRef = useRef(SYNC);

  // Remove legacy email-auth sessions from older versions; this build expects a verified shared PIN.
  useEffect(() => {
    if (session && !session.pin) {
      setSession(null);
      sessRef.current = null;
      setSyncMeta({ version: 0, at: 0, by: "", dirty: false });
      setSyncStatus("off");
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    try {
      history.replaceState(null, "", "#" + tab);
    } catch {
      /* abaikan */
    }
  }, [tab]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Gabungkan itinerary asli + perubahan pengguna (edit, hapus, tambah)
  const allDays = useMemo(() => {
    const norm = (i) => ({
      ...i,
      time: i.time || "",
      zh: i.zh || "",
      duration: i.duration || "",
      transport: i.transport || "",
      note: i.note || "",
      map: i.map || "",
      photo: i.photo || "",
      photos: Array.isArray(i.photos) ? i.photos : [],
    });

    const mergedDays = [...days, ...customDays].map((d) => ({
      ...d,
      ...(dayEdits[d.id] || {}),
    }));

    // Urutkan berdasarkan dayOrder.
    // Hari yang belum ada dalam dayOrder ditempatkan berdasarkan tanggal.
    const orderMap = new Map(dayOrder.map((id, index) => [id, index]));

    mergedDays.sort((a, b) => {
      const indexA = orderMap.has(a.id) ? orderMap.get(a.id) : Infinity;
      const indexB = orderMap.has(b.id) ? orderMap.get(b.id) : Infinity;

      if (indexA !== indexB) return indexA - indexB;

      return a.date.localeCompare(b.date);
    });

    return mergedDays.map((d, index) => {
      const base = d.items
        .filter((i) => !hidden.includes(i.id))
        .map((i) => norm({ ...i, ...(edits[i.id] || {}) }));

      const extraItems = (custom[d.id] || []).map((i) =>
        norm({ ...i, ...(edits[i.id] || {}) }),
      );

      const items = [...base, ...extraItems].sort(
        (a, b) => timeValue(a.time) - timeValue(b.time),
      );

      const merged = {
        ...d,
        items,
      };

      return {
        ...merged,
        n: index + 1,
        weekday: new Date(`${merged.date}T12:00:00`).toLocaleDateString(
          "id-ID",
          { weekday: "long" },
        ),
      };
    });
  }, [edits, hidden, custom, dayEdits, customDays, dayOrder]);

  const payload = useMemo(
    () => ({
      edits,
      hidden,
      custom,
      dayEdits,
      customDays,
      dayOrder,
      notes,
      done,
      checked,
      extra,
      plan,
      rate,
      actual,
      details,
    }),
    [
      edits,
      hidden,
      custom,
      dayEdits,
      customDays,
      dayOrder,
      notes,
      done,
      checked,
      extra,
      plan,
      rate,
      actual,
      details,
    ],
  );
  const payloadKey = JSON.stringify(payload);
  const payloadRef = useRef(payload);
  payloadRef.current = payload;
  const payloadKeyRef = useRef(payloadKey);
  payloadKeyRef.current = payloadKey;

  const today = todayIso();
  const toStart = dayDiff(today, trip.startDate);
  const dayIndex = dayDiff(trip.startDate, today) + 1;
  const inTrip =
    today >= (allDays[0]?.date || trip.startDate) &&
    today <= (allDays[allDays.length - 1]?.date || trip.endDate);

  const allItems = useMemo(() => allDays.flatMap((d) => d.items), [allDays]);
  const doneCount = allItems.filter((i) => done[i.id]).length;
  const progress = allItems.length
    ? Math.round((doneCount / allItems.length) * 100)
    : 0;

  const dayStats = useMemo(() => {
    const out = {};
    allDays.forEach((d) => {
      out[d.id] = {
        total: d.items.length,
        done: d.items.filter((i) => done[i.id]).length,
      };
    });
    return out;
  }, [allDays, done]);

  const totalCny = plan.reduce((s, p) => s + Number(p.amount || 0), 0);

  function toggleDone(id) {
    setDone({ ...done, [id]: !done[id] });
  }

  function saveItem(dayId, patch, existing) {
    if (existing) {
      setEdits({ ...edits, [existing.id]: patch });
      return;
    }
    const newItem = {
      id: `${dayId}-c${Date.now()}`,
      custom: true,
      minutes: 60,
      ...patch,
    };
    setCustom({ ...custom, [dayId]: [...(custom[dayId] || []), newItem] });
  }

  function deleteItem(id) {
    const isCustom = Object.values(custom).some((list) =>
      list.some((i) => i.id === id),
    );
    if (isCustom) {
      const next = {};
      Object.keys(custom).forEach((k) => {
        next[k] = custom[k].filter((i) => i.id !== id);
      });
      setCustom(next);
    } else {
      setHidden([...new Set([...hidden, id])]);
    }
    const e = { ...edits };
    delete e[id];
    setEdits(e);
  }

  function saveDay(dayId, patch) {
    setDayEdits({
      ...dayEdits,
      [dayId]: { ...(dayEdits[dayId] || {}), ...patch },
    });
  }

  // Tukar tanggal dua hari agar seluruh aktivitas, foto, dan catatan tetap
  // melekat pada hari asalnya. Data hotel di tab Info tidak disentuh.
  function swapDay(dayId, direction) {
    const currentOrder = allDays.map((day) => day.id);

    const currentIndex = currentOrder.indexOf(dayId);
    const targetIndex = currentIndex + direction;

    if (
      currentIndex === -1 ||
      targetIndex < 0 ||
      targetIndex >= currentOrder.length
    ) {
      return;
    }

    // Tukar posisi ID hari, bukan hanya tanggalnya.
    const newOrder = [...currentOrder];

    [newOrder[currentIndex], newOrder[targetIndex]] = [
      newOrder[targetIndex],
      newOrder[currentIndex],
    ];

    setDayOrder(newOrder);

    setToast(
      `Hari ${currentIndex + 1} dan Hari ${targetIndex + 1} berhasil ditukar.`,
    );
  }

  function addDay() {
    const last = allDays[allDays.length - 1];
    const nextDate = new Date(`${last?.date || trip.endDate}T12:00:00`);
    nextDate.setDate(nextDate.getDate() + 1);
    const date = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(nextDate.getDate()).padStart(2, "0")}`;
    const id = `custom-day-${Date.now()}`;
    setCustomDays([
      ...customDays,
      {
        id,
        custom: true,
        n: allDays.length + 1,
        date,
        city: last?.city || "shenzhen",
        headline: "Hari baru",
        weather: "",
        items: [],
      },
    ]);
    setSelectedDay(id);
    setToast("Hari baru ditambahkan.");
  }

  function deleteDay(dayId) {
    if (!customDays.some((d) => d.id === dayId)) return;
    if (!window.confirm("Hapus hari tambahan ini beserta jadwal di dalamnya?"))
      return;
    setCustomDays(customDays.filter((d) => d.id !== dayId));
    setDayOrder((prev) => prev.filter((id) => id !== dayId))
    const nextCustom = { ...custom };
    delete nextCustom[dayId];
    setCustom(nextCustom);
    const nextNotes = { ...notes };
    delete nextNotes[dayId];
    setNotes(nextNotes);
    const nextDayEdits = { ...dayEdits };
    delete nextDayEdits[dayId];
    setDayEdits(nextDayEdits);
    setSelectedDay("all");
  }

  function resetItinerary() {
    if (
      !window.confirm(
        "Kembalikan itinerary ke versi awal? Semua edit, tambahan, dan penghapusan akan hilang.",
      )
    )
      return;
    setEdits({});
    setHidden([]);
    setCustom({});
    setDayEdits({});
    setCustomDays([]);
    setDayOrder([]);
    setNotes({});
    setDone({});
    setToast("Itinerary dikembalikan ke versi awal.");
  }

  function exportIcs() {
    downloadIcs(allDays);
    setToast(
      "File .ics diunduh — impor ke Google Calendar atau Apple Calendar.",
    );
  }

  // ---------- fungsi sinkronisasi ----------

  function applyRemote(data) {
    if (!data) return;
    applying.current = true;
    if (data.edits) setEdits(data.edits);
    if (data.hidden) setHidden(data.hidden);
    if (data.custom) setCustom(data.custom);
    if (data.dayEdits) setDayEdits(data.dayEdits);
    if (data.customDays) setCustomDays(data.customDays);
    if (data.dayOrder) setDayOrder(data.dayOrder);
    if (data.notes) setNotes(data.notes);
    if (data.done) setDone(data.done);
    if (data.checked) setChecked(data.checked);
    if (data.extra) setExtra(data.extra);
    if (data.plan) setPlan(data.plan);
    if (typeof data.rate === "number") setRate(data.rate);
    if (data.actual) setActual(data.actual);
    if (data.details) setDetails(data.details);
    setTimeout(() => {
      lastPushed.current = payloadKeyRef.current;
      applying.current = false;
    }, 500);
  }

  async function withSession() {
    let s = sessRef.current;
    const cfg = cfgRef.current;
    if (!s) throw new Error("Belum masuk");
    if (sessionExpiring(s)) {
      s = await refreshSession({ url: cfg.url, key: cfg.key, session: s });
      setSession(s);
      sessRef.current = s;
    }
    return s;
  }

  async function doPush({ force = false } = {}) {
    const cfg = cfgRef.current;
    if (!sessRef.current || !cfg.url) return;
    setBusy(true);
    setSyncStatus("syncing");
    setSyncMsg("Mengunggah perubahan…");
    try {
      const s = await withSession();
      const id = cfg.tripId || DEFAULT_TRIP_ID;
      let row;
      if (force) {
        const remote = await fetchTrip({
          url: cfg.url,
          key: cfg.key,
          session: s,
          id,
        });
        row = await overwriteTrip({
          url: cfg.url,
          key: cfg.key,
          session: s,
          id,
          data: payloadRef.current,
          version: remote?.version ?? 0,
        });
      } else {
        row = await saveTrip({
          url: cfg.url,
          key: cfg.key,
          session: s,
          id,
          data: payloadRef.current,
          version: metaRef.current.version,
        });
      }
      lastPushed.current = payloadKeyRef.current;
      setSyncMeta({
        version: row.version,
        at: Date.now(),
        by: row.updated_by || "PIN",
        dirty: false,
      });
      setSyncStatus("ok");
      setSyncMsg(`Tersimpan ke cloud · ${clock()}`);
    } catch (e) {
      if (e.code === "conflict") {
        setSyncStatus("conflict");
        setSyncMsg(friendlyError(e));
      } else {
        setSyncStatus("error");
        setSyncMsg(friendlyError(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function doPull({ quiet = false } = {}) {
    const cfg = cfgRef.current;
    if (!sessRef.current || !cfg.url) return;
    if (!quiet) setBusy(true);
    try {
      const s = await withSession();
      const id = cfg.tripId || DEFAULT_TRIP_ID;
      const remote = await fetchTrip({
        url: cfg.url,
        key: cfg.key,
        session: s,
        id,
      });
      if (!remote) {
        // dokumen cloud belum ada → unggah dokumen lokal
        setBusy(false);
        await doPush();
        return;
      }
      if (remote.version === metaRef.current.version) {
        setSyncStatus(metaRef.current.dirty ? "dirty" : "ok");
        return;
      }
      if (metaRef.current.dirty) {
        setSyncStatus("conflict");
        setSyncMsg("Ada perubahan lokal dan perubahan dari perangkat lain.");
        return;
      }
      applyRemote(remote.data);
      setSyncMeta({
        version: remote.version,
        at: remote.updated_at ? Date.parse(remote.updated_at) : Date.now(),
        by: remote.updated_by || "",
        dirty: false,
      });
      setSyncStatus("ok");
      setSyncMsg(`Dimuat dari cloud · ${clock()}`);
    } catch (e) {
      setSyncStatus("error");
      setSyncMsg(friendlyError(e));
    } finally {
      if (!quiet) setBusy(false);
    }
  }

  function isLocalPristine() {
    return (
      Object.keys(edits).length === 0 &&
      hidden.length === 0 &&
      Object.keys(custom).length === 0 &&
      Object.keys(dayEdits).length === 0 &&
      customDays.length === 0 &&
      Object.keys(notes).length === 0 &&
      Object.keys(done).length === 0 &&
      Object.keys(checked).length === 0 &&
      extra.length === 0 &&
      JSON.stringify(plan) === JSON.stringify(budgetPlan) &&
      rate === 2300 &&
      Object.keys(actual).length === 0 &&
      JSON.stringify(details) === JSON.stringify(DEFAULT_DETAILS)
    );
  }

  async function afterAuth(s) {
    const cfg = cfgRef.current;
    try {
      const remote = await fetchTrip({
        url: cfg.url,
        key: cfg.key,
        session: s,
        id: cfg.tripId || DEFAULT_TRIP_ID,
      });
      if (!remote) {
        setSyncMeta({ version: 0, at: 0, by: "", dirty: true });
        setBusy(false);
        await doPush();
        return;
      }
      if (remote.version === metaRef.current.version) {
        setSyncStatus("ok");
        setSyncMsg(`Terhubung · versi ${remote.version}`);
        return;
      }
      if (isLocalPristine()) {
        applyRemote(remote.data);
        setSyncMeta({
          version: remote.version,
          at: remote.updated_at ? Date.parse(remote.updated_at) : Date.now(),
          by: remote.updated_by || "",
          dirty: false,
        });
        setSyncStatus("ok");
        setSyncMsg("Itinerary dari cloud dimuat.");
        return;
      }
      setSyncStatus("conflict");
      setSyncMsg(
        "Cloud sudah berisi itinerary. Pilih versi mana yang dipakai.",
      );
    } catch (e) {
      setSyncStatus("error");
      setSyncMsg(friendlyError(e));
    }
  }

  async function handleSignIn({ pin }) {
    setBusy(true);
    setSyncMsg("");
    try {
      lastPushed.current = payloadKeyRef.current;
      const s = await signIn({
        url: SYNC.url,
        key: SYNC.key,
        pin,
        id: SYNC.tripId || DEFAULT_TRIP_ID,
      });
      setSession(s);
      sessRef.current = s;
      setBusy(false);
      await afterAuth(s);
    } catch (e) {
      setSyncStatus("error");
      setSyncMsg(friendlyError(e));
      setBusy(false);
    }
  }

  async function handleSignOut() {
    const cfg = cfgRef.current;
    await signOut({ url: cfg.url, key: cfg.key, session: sessRef.current });
    setSession(null);
    sessRef.current = null;
    setSyncStatus("off");
    setSyncMsg("");
    setSyncMeta({ ...metaRef.current, dirty: false });
  }

  async function useCloudVersion() {
    const cfg = cfgRef.current;
    setBusy(true);
    try {
      const s = await withSession();
      const remote = await fetchTrip({
        url: cfg.url,
        key: cfg.key,
        session: s,
        id: cfg.tripId || DEFAULT_TRIP_ID,
      });
      if (remote) {
        applyRemote(remote.data);
        setSyncMeta({
          version: remote.version,
          at: remote.updated_at ? Date.parse(remote.updated_at) : Date.now(),
          by: remote.updated_by || "",
          dirty: false,
        });
        setSyncStatus("ok");
        setSyncMsg("Versi cloud dipakai.");
      }
    } catch (e) {
      setSyncStatus("error");
      setSyncMsg(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  async function forcePush() {
    await doPush({ force: true });
  }

  // unggah otomatis setelah berhenti mengedit
  useEffect(() => {
    if (!session || !SYNC_ENABLED) return;
    if (applying.current) return;
    if (syncStatus === "conflict") return;
    if (payloadKeyRef.current === lastPushed.current) return;
    setSyncStatus((prev) => (prev === "syncing" ? prev : "dirty"));
    const t = setTimeout(() => {
      if (!applying.current) doPush();
    }, 2200);
    return () => clearTimeout(t);
  }, [payloadKey, session, syncStatus]);

  // tarik perubahan berkala + saat tab kembali aktif
  useEffect(() => {
    if (!session || !SYNC_ENABLED) return;
    const tick = () => {
      if (document.visibilityState === "visible") doPull({ quiet: true });
    };
    const iv = setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(iv);
      window.removeEventListener("focus", tick);
    };
  }, [session]);

  const syncTone =
    syncStatus === "ok"
      ? "ok"
      : syncStatus === "error" || syncStatus === "conflict"
        ? "bad"
        : "muted";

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
            {formatDateId(allDays[0]?.date || trip.startDate, {
              year: "numeric",
            })}{" "}
            – {formatDateId(allDays[allDays.length - 1]?.date || trip.endDate)}
          </p>
          <div className="side-progress">
            <div className="sp-top">
              <span>
                {doneCount} / {allItems.length} selesai
              </span>
              <strong>{progress}%</strong>
            </div>
            <div className="sp-bar">
              <span style={{ width: progress + "%" }} />
            </div>
          </div>
        </div>

        <nav className="side-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? "active" : ""}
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
              <i style={{ background: "#2f6fe0" }} /> Shenzhen{" "}
              <em>26–28 Mar</em>
            </li>
            <li>
              <i style={{ background: "#d1495b" }} /> Guangzhou{" "}
              <em>28–30 Mar</em>
            </li>
            <li>
              <i style={{ background: "#c47b13" }} /> Foshan <em>30 Mar</em>
            </li>
            <li>
              <i style={{ background: "#0f766e" }} /> Zhuhai{" "}
              <em>31 Mar–3 Apr</em>
            </li>
            <li>
              <i style={{ background: "#7551c9" }} /> Zhongshan <em>2 Apr</em>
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
          <button
            type="button"
            className="btn ghost sm full"
            onClick={() => setTab("info")}
          >
            <Icon name="cloud" size={14} />
            {session
              ? syncStatus === "ok"
                ? "Tersinkron"
                : "Cek sinkronisasi"
              : "Sinkronisasi"}
          </button>
          <button
            type="button"
            className="btn ghost sm full"
            onClick={exportIcs}
          >
            <Icon name="download" size={14} /> Ekspor .ics
          </button>
          <button
            type="button"
            className="btn ghost sm full"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={14} />
            {theme === "dark" ? "Mode terang" : "Mode gelap"}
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
            <button
              type="button"
              className={`btn-icon ${session ? `has-dot ${syncTone}` : ""}`}
              onClick={() => setTab("info")}
              title={
                session ? `Sinkronisasi: ${syncStatus}` : "Atur sinkronisasi"
              }
            >
              <Icon name="cloud" size={16} />
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={exportIcs}
              title="Ekspor .ics"
            >
              <Icon name="download" size={16} />
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title="Ganti tema"
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
            </button>
          </div>
        </header>

        <div className="content">
          <section className="hero">
            <div className="hero-main">
              <span className="eyebrow">
                {formatDateId(allDays[0]?.date || trip.startDate)} –{" "}
                {formatDateId(
                  allDays[allDays.length - 1]?.date || trip.endDate,
                )}
              </span>
              <h1>
                {trip.title}
                <span className="hero-cn">中国行</span>
              </h1>
              <p className="hero-sub">{trip.subtitle}</p>
              <div className="hero-badges">
                <span>
                  <Icon name="calendar" size={13} /> {allDays.length} hari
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
              <span className="cd-label">
                {inTrip ? "Sedang di China" : "Hitung mundur"}
              </span>
              <strong className="cd-num">
                {inTrip ? `Hari ${dayIndex}` : Math.max(toStart, 0)}
              </strong>
              <span className="cd-sub">
                {inTrip
                  ? "selamat menikmati perjalanan"
                  : toStart > 0
                    ? "hari lagi ke keberangkatan"
                    : "perjalanan sudah lewat"}
              </span>
            </div>
          </section>

          {tab === "itinerary" && (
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
              onAddDay={addDay}
              onDeleteDay={deleteDay}
              onSwapDay={swapDay}
              filters={filters}
              setFilters={setFilters}
            />
          )}
          {tab === "rute" && <Routes />}
          {tab === "peta" && <MapView allDays={allDays} />}
          {tab === "budget" && (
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
          {tab === "checklist" && (
            <Checklist
              checked={checked}
              setChecked={setChecked}
              extra={extra}
              setExtra={setExtra}
              onReset={() => setChecked({})}
            />
          )}
          {tab === "info" && (
            <>
              <Sync
                cfg={SYNC}
                enabled={SYNC_ENABLED}
                session={session}
                meta={syncMeta}
                status={syncStatus}
                message={syncMsg}
                busy={busy}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onSyncNow={() => (syncMeta.dirty ? doPush() : doPull())}
                onUseCloud={useCloudVersion}
                onOverwrite={forcePush}
              />
              <Info
                details={details}
                setDetails={setDetails}
                onExport={exportIcs}
                onPrint={() => window.print()}
                onReset={resetItinerary}
              />
            </>
          )}

          <footer className="foot">
            <span>
              Dibuat untuk perjalanan{" "}
              {formatDateId(allDays[0]?.date || trip.startDate)} –{" "}
              {formatDateId(allDays[allDays.length - 1]?.date || trip.endDate)}.
            </span>
            <span>
              {session
                ? "Terhubung ke database bersama — perubahan dibagikan ke perangkat lain."
                : "Semua perubahan tersimpan otomatis di browser ini."}
            </span>
          </footer>
        </div>
      </main>

      <nav className="mobile-nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? "active" : ""}
            onClick={() => {
              setTab(t.id);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon name={t.icon} size={19} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {syncStatus === "conflict" && tab !== "info" && (
        <button
          type="button"
          className="sync-banner"
          onClick={() => setTab("info")}
        >
          <Icon name="cloud" size={15} />
          Ada versi baru dari perangkat lain — ketuk untuk memilih
        </button>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
