import { days, trip } from '../src/data/trip.js'
import fs from 'node:fs'

const cityZh = Object.fromEntries(trip.cities.map((c) => [c.id, c.zh]))
const cityEn = Object.fromEntries(trip.cities.map((c) => [c.id, c.name]))

const list = []
for (const d of days) {
  for (const it of d.items) {
    if (!it.map) continue
    list.push({
      id: it.id,
      day: d.id,
      city: d.city,
      cityEn: cityEn[d.city],
      cityZh: cityZh[d.city],
      title: it.title,
      zh: it.zh || '',
      query: it.map,
    })
  }
}
fs.writeFileSync('scripts/places.json', JSON.stringify(list, null, 2), 'utf8')
console.log('places', list.length)