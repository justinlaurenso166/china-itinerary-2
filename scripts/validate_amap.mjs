// Verify the itinerary's stored WGS-84 points against Amap Geocoding API.
// Run: AMAP_WEB_KEY=your_key node scripts/validate_amap.mjs
// Output is a report only; it does not overwrite coordinates automatically.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const key = process.env.AMAP_WEB_KEY
if (!key) {
  console.error('Missing AMAP_WEB_KEY. Create an Amap Web Service key first.')
  process.exit(1)
}
const places = JSON.parse(fs.readFileSync(path.join(root, 'scripts/places.json'), 'utf8'))
const coords = JSON.parse(fs.readFileSync(path.join(root, 'scripts/coords_raw.json'), 'utf8'))

function wgs84ToGcj02(lat, lng) {
  const a = 6378245.0, ee = 0.00669342162296594323
  const tLat = (x,y) => -100+2*x+3*y+0.2*y*y+0.1*x*y+0.2*Math.sqrt(Math.abs(x))+(20*Math.sin(6*x*Math.PI)+20*Math.sin(2*x*Math.PI))*2/3+(20*Math.sin(y*Math.PI)+40*Math.sin(y/3*Math.PI))*2/3+(160*Math.sin(y/12*Math.PI)+320*Math.sin(y*Math.PI/30))*2/3
  const tLng = (x,y) => 300+x+2*y+0.1*x*x+0.1*x*y+0.1*Math.sqrt(Math.abs(x))+(20*Math.sin(6*x*Math.PI)+20*Math.sin(2*x*Math.PI))*2/3+(20*Math.sin(x*Math.PI)+40*Math.sin(x/3*Math.PI))*2/3+(150*Math.sin(x/12*Math.PI)+300*Math.sin(x/30*Math.PI))*2/3
  if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) return [lat,lng]
  let dLat=tLat(lng-105,lat-35), dLng=tLng(lng-105,lat-35)
  const rad=lat/180*Math.PI, magic=Math.sin(rad), mm=1-ee*magic*magic, sqrt=Math.sqrt(mm)
  dLat=dLat*180/((a*(1-ee))/(mm*sqrt)*Math.PI); dLng=dLng*180/(a/sqrt*Math.cos(rad)*Math.PI)
  return [lat+dLat,lng+dLng]
}
function distance(a,b) {
  const r=Math.PI/180, dLat=(a[0]-b[0])*r, dLng=(a[1]-b[1])*r
  const h=Math.sin(dLat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLng/2)**2
  return 6371000*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))
}

const report=[]
const approximate = new Set(['d1-4','d1-9','d2-4','d2-7','d3-4','d5-1','d5-8','d8-7'])
for (const place of places) {
  const stored=coords[place.id]
  if (!stored) { report.push({id:place.id,title:place.title,status:'NO_COORDINATE'}); continue }
  const address=place.query || `${place.zh} ${place.cityZh}`
  const url=new URL('https://restapi.amap.com/v3/geocode/geo')
  url.searchParams.set('key',key); url.searchParams.set('address',address); url.searchParams.set('city',place.cityZh)
  try {
    const response=await fetch(url)
    const data=await response.json()
    const geo=data.geocodes?.[0]
    if (!geo?.location) { report.push({id:place.id,title:place.title,status:'NOT_FOUND',info:data.info}); continue }
    const [lng,lat]=geo.location.split(',').map(Number)
    const converted=wgs84ToGcj02(stored[0],stored[1])
    const delta=Math.round(distance(converted,[lat,lng]))
    report.push({id:place.id,title:place.title,status:delta<=150 && !approximate.has(place.id)?'CLOSE':'REVIEW',source_approx:approximate.has(place.id),delta_m:delta,amap_name:geo.formatted_address,amap_gcj02:[lat,lng]})
  } catch (error) { report.push({id:place.id,title:place.title,status:'ERROR',info:error.message}) }
  await new Promise(resolve=>setTimeout(resolve,120))
}
const out=path.join(root,'scripts/amap_validation_report.json')
fs.writeFileSync(out,JSON.stringify(report,null,2))
for (const row of report) console.log(`${row.status.padEnd(14)} ${row.id} ${row.delta_m ?? ''}m ${row.title}`)
console.log(`Saved ${report.length} checks to ${out}`)
