import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { trip, categories } from '../data/trip'
import Icon from './Icon'
import { shortDate, yuan } from '../lib/utils'

// Nominatim/OSM coordinates are WGS-84; Amap basemaps use GCJ-02.
function wgs84ToGcj02(lat, lng) {
  const a = 6378245.0, ee = 0.00669342162296594323
  const transformLat = (x, y) => -100 + 2*x + 3*y + 0.2*y*y + 0.1*x*y + 0.2*Math.sqrt(Math.abs(x)) + (20*Math.sin(6*x*Math.PI)+20*Math.sin(2*x*Math.PI))*2/3 + (20*Math.sin(y*Math.PI)+40*Math.sin(y/3*Math.PI))*2/3 + (160*Math.sin(y/12*Math.PI)+320*Math.sin(y*Math.PI/30))*2/3
  const transformLng = (x, y) => 300 + x + 2*y + 0.1*x*x + 0.1*x*y + 0.1*Math.sqrt(Math.abs(x)) + (20*Math.sin(6*x*Math.PI)+20*Math.sin(2*x*Math.PI))*2/3 + (20*Math.sin(x*Math.PI)+40*Math.sin(x/3*Math.PI))*2/3 + (150*Math.sin(x/12*Math.PI)+300*Math.sin(x/30*Math.PI))*2/3
  if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) return [lat, lng]
  let dLat = transformLat(lng-105, lat-35), dLng = transformLng(lng-105, lat-35)
  const rad = lat/180*Math.PI, magic = Math.sin(rad), mm = 1-ee*magic*magic, sqrt = Math.sqrt(mm)
  dLat = dLat*180/((a*(1-ee))/(mm*sqrt)*Math.PI); dLng = dLng*180/(a/sqrt*Math.cos(rad)*Math.PI)
  return [lat+dLat, lng+dLng]
}

// Semua basemap di bawah ini gratis tanpa API key.
const BASEMAPS = {
  amap: {
    label: 'Amap',
    url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
    subdomains: '1234',
    attribution: '&copy; <a href="https://amap.com">高德地图 AutoNavi</a>',
    maxZoom: 18,
  },
  osm: {
    label: 'OSM',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },

}

function pinIcon(number, color) {
  return L.divIcon({
    className: 'poi-pin-wrap',
    html: `<span class="poi-pin" style="--c:${color}">${number}</span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  })
}

// Jaga ukuran peta saat layout berubah, lalu pas kan tampilan ke titik-titik
function Fit({ points, focus }) {
  const map = useMap()
  const key = points.map((p) => p.join(',')).join('|')
  const fit = () => {
    if (!points.length) return
    if (focus) {
      map.setView(focus, 14)
      return
    }
    if (points.length === 1) {
      map.setView(points[0], 15)
      return
    }
    map.fitBounds(L.latLngBounds(points), { padding: [44, 44], maxZoom: 13 })
  }

  useEffect(() => {
    map.invalidateSize()
    const t = setTimeout(fit, 80)
    return () => clearTimeout(t)
  }, [key, focus]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = map.getContainer()
    const ro = new ResizeObserver(() => {
      map.invalidateSize()
      fit()
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

// Saat titik dipilih dari daftar: terbangkan peta + buka popup pin
function Focus({ activeId, points, markers }) {
  const map = useMap()
  useEffect(() => {
    if (!activeId) return
    const p = points.find((x) => x.id === activeId)
    if (!p) return
    map.flyTo(p.pos, 15, { duration: 0.8 })
    const m = markers.current[activeId]
    if (m) setTimeout(() => m.openPopup(), 850)
  }, [activeId]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

export default function MapView({ allDays }) {
  const [scope, setScope] = useState('all')
  const [activeId, setActiveId] = useState(null)
  const [base, setBase] = useState('amap')
  const markers = useRef({})

  const days = scope === 'all' ? allDays : allDays.filter((d) => d.id === scope)

  const points = useMemo(() => {
    const out = []
    days.forEach((d) => {
      const city = trip.cities.find((c) => c.id === d.city)
      let n = 0
      d.items.forEach((item) => {
        if (typeof item.lat === 'number' && typeof item.lng === 'number') {
          n += 1
          out.push({
            ...item,
            day: d,
            city,
            index: n,
            color: city?.color || '#cb4a1d',
            pos: [item.lat, item.lng],
          })
        }
      })
    })
    return out
  }, [days])

  const missing = days.reduce(
    (s, d) => s + d.items.filter((i) => typeof i.lat !== 'number' || typeof i.lng !== 'number').length,
    0
  )

  const displayPoints = points.map((p) => ({ ...p, pos: base === 'amap' ? wgs84ToGcj02(p.pos[0], p.pos[1]) : p.pos }))
  const line = displayPoints.map((p) => p.pos)
  const focus = activeId ? displayPoints.find((p) => p.id === activeId)?.pos : null
  const tiles = BASEMAPS[base] || BASEMAPS.amap

  return (
    <div className="view">
      <div className="panel map-panel">
        <div className="panel-head">
          <div>
            <h3>Peta perjalanan</h3>
            <p className="muted small">
              {points.length} titik dengan koordinat · peta gratis, tanpa API key
              {missing > 0 ? ` · ${missing} aktivitas belum punya titik` : ''}
            </p>
          </div>
          <span className="badge-soft">
            <Icon name="pin" size={14} /> {days.length} hari
          </span>
        </div>

        <div className="map-chips">
          <button
            type="button"
            className={`map-chip ${scope === 'all' ? 'active' : ''}`}
            onClick={() => {
              setScope('all')
              setActiveId(null)
            }}
          >
            Semua hari
          </button>
          {allDays.map((d) => {
            const c = trip.cities.find((x) => x.id === d.city)
            return (
              <button
                type="button"
                key={d.id}
                className={`map-chip ${scope === d.id ? 'active' : ''}`}
                onClick={() => {
                  setScope(d.id)
                  setActiveId(null)
                }}
              >
                <i style={{ background: c?.color }} />
                H{d.n} · {shortDate(d.date)}
              </button>
            )
          })}
        </div>

        <div className="map-wrap">
          <MapContainer
            center={[22.75, 113.5]}
            zoom={10}
            scrollWheelZoom
            className="map-canvas"
            attributionControl
          >
            <TileLayer
              key={base}
              url={tiles.url}
              {...(tiles.subdomains ? { subdomains: tiles.subdomains } : {})}
              attribution={tiles.attribution}
              maxZoom={tiles.maxZoom}
            />
            <Fit points={displayPoints.map((p) => p.pos)} focus={focus} />
            <Focus activeId={activeId} points={displayPoints} markers={markers} />

            {scope !== 'all' && line.length > 1 && (
              <Polyline
                positions={line}
                pathOptions={{ color: '#cb4a1d', weight: 2.5, dashArray: '6 6' }}
              />
            )}

            {displayPoints.map((p) => (
              <Marker
                key={`${p.day.id}-${p.id}`}
                position={p.pos}
                icon={pinIcon(p.index, p.color)}
                ref={(m) => {
                  if (m) markers.current[p.id] = m
                }}
                eventHandlers={{ click: () => setActiveId(p.id) }}
              >
                <Popup>
                  <div className="popup">
                    <span className="popup-day" style={{ '--c': p.color }}>
                      Hari {p.day.n} · {shortDate(p.day.date)} · {p.city?.name}
                    </span>
                    <strong className="popup-title">
                      {p.time ? `${p.time} · ` : ''}
                      {p.title}
                    </strong>
                    {p.zh && <span className="popup-zh">{p.zh}</span>}
                    {p.cost ? <span className="popup-meta">±{yuan(p.cost)}</span> : null}
                    {p.approx && (
                      <span className="popup-meta warn">Titik perkiraan — bisa dikoreksi lewat Edit.</span>
                    )}
                    <div className="popup-links">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          p.map || p.title
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Google Maps
                      </a>
                      <a
                        href={`https://uri.amap.com/marker?position=${wgs84ToGcj02(p.lat, p.lng)[1]},${wgs84ToGcj02(p.lat, p.lng)[0]}&name=${encodeURIComponent(
                          p.title
                        )}&coordinate=gaode&callnative=0`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Amap
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          <div className="map-basemaps" role="group" aria-label="Pilih basemap">
            {Object.entries(BASEMAPS).map(([k, v]) => (
              <button
                type="button"
                key={k}
                className={base === k ? 'active' : ''}
                onClick={() => setBase(k)}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="map-legend">
            {trip.cities.map((c) => (
              <span key={c.id}>
                <i style={{ background: c.color }} /> {c.name}
              </span>
            ))}
          </div>
        </div>

        <p className="muted tiny map-note">
          Ketuk pin untuk detail, atau pilih dari daftar di bawah. Garis putus-putus menunjukkan urutan
          kunjungan pada hari yang dipilih. Peta Amap paling lancar dibuka di China, labelnya juga Mandarin. OSM pakai OpenStreetMap.
        </p>
      </div>

      <div className="panel">
        <div className="panel-head tight">
          <h3>Daftar titik · {scope === 'all' ? 'semua hari' : `Hari ${days[0]?.n}`}</h3>
          <span className="badge-soft">{points.length} titik</span>
        </div>
        <ul className="stop-list">
          {displayPoints.map((p) => (
            <li key={`${p.day.id}-${p.id}`}>
              <button
                type="button"
                className={activeId === p.id ? 'active' : ''}
                onClick={() => setActiveId(p.id)}
              >
                <span className="stop-num" style={{ '--c': p.color }}>
                  {p.index}
                </span>
                <span className="stop-text">
                  <strong>{p.title}</strong>
                  <em>
                    H{p.day.n} · {p.time || '—'} · {categories[p.cat]?.label || 'Aktivitas'}
                    {p.approx ? ' · titik perkiraan' : ''}
                  </em>
                </span>
              </button>
            </li>
          ))}
          {points.length === 0 && <li className="empty">Belum ada titik di hari ini.</li>}
        </ul>
      </div>
    </div>
  )
}