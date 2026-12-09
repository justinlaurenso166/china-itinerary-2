import { trip, days } from '../data/trip'

// Ubah "10.00" + tanggal lokal China menjadi format UTC untuk file .ics
function toUtc(dateIso, time) {
  if (!time || !/^\d{1,2}[.:]\d{2}$/.test(time)) return null
  const [h, m] = time.split(/[.:]/).map(Number)
  const d = new Date(`${dateIso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+08:00`)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    '00Z'
  )
}

function esc(s = '') {
  return String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
}

function fold(line) {
  // RFC 5545: baris maksimal 75 oktet
  const out = []
  let rest = line
  while (rest.length > 73) {
    out.push(rest.slice(0, 73))
    rest = ' ' + rest.slice(73)
  }
  out.push(rest)
  return out.join('\r\n')
}

export function buildIcs(tripDays = days) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//China Trip Planner//ID//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(trip.title)} 2027`,
    'X-WR-TIMEZONE:Asia/Shanghai',
  ]

  tripDays.forEach((day) => {
    day.items.forEach((item, idx) => {
      const start = toUtc(day.date, item.time)
      if (!start) return
      const startDate = new Date(
        `${day.date}T${item.time.replace('.', ':')}:00+08:00`
      )
      const endDate = new Date(startDate.getTime() + (item.minutes || 60) * 60000)
      const pad = (n) => String(n).padStart(2, '0')
      const end =
        endDate.getUTCFullYear() +
        pad(endDate.getUTCMonth() + 1) +
        pad(endDate.getUTCDate()) +
        'T' +
        pad(endDate.getUTCHours()) +
        pad(endDate.getUTCMinutes()) +
        '00Z'

      const desc = [item.transport ? `Transport: ${item.transport}` : '', item.note || '']
        .filter(Boolean)
        .join('\\n')

      lines.push(
        'BEGIN:VEVENT',
        `UID:${day.id}-${idx}-chinatrip2027@local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${start}`,
        `DTEND:${end}`,
        `SUMMARY:${esc(`${item.time} ${item.title}`)}`,
        desc ? `DESCRIPTION:${esc(desc)}` : '',
        item.map ? `LOCATION:${esc(item.map)}` : '',
        'END:VEVENT'
      )
    })
  })

  lines.push('END:VCALENDAR')
  return lines
    .filter(Boolean)
    .map(fold)
    .join('\r\n')
}

export function downloadIcs(tripDays) {
  const blob = new Blob([buildIcs(tripDays)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'Itinerary China 2027.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}