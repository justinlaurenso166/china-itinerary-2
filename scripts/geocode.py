import urllib.request, urllib.parse, json, time, os

BASE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(BASE, "places.json"), encoding="utf-8") as f:
    places = json.load(f)

CITY_HINTS = {
    "shenzhen": ["shenzhen", "深圳"],
    "guangzhou": ["guangzhou", "广州"],
    "foshan": ["foshan", "佛山"],
    "zhuhai": ["zhuhai", "珠海"],
    "zhongshan": ["zhongshan", "中山"],
}

def geocode(q, city=None):
    params = {
        "q": q,
        "format": "json",
        "limit": 3,
        "countrycodes": "cn",
        "accept-language": "zh,en",
    }
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(
        url, headers={"User-Agent": "china-trip-planner/1.0 (personal travel itinerary)"}
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        data = json.load(r)
    if not data:
        return None
    if city:
        hints = CITY_HINTS.get(city, [])
        for item in data:
            dn = (item.get("display_name") or "").lower()
            if any(h.lower() in dn for h in hints):
                return item
    return data[0]

out = {}
report = []
for i, p in enumerate(places, 1):
    got = None
    err = ""
    queries = [p["query"]]
    if p["zh"]:
        queries.append(f'{p["zh"]} {p["cityZh"]}')
    queries.append(f'{p["title"]} {p["cityEn"]}')
    for q in queries:
        try:
            got = geocode(q, p["city"])
        except Exception as e:
            err = f"{type(e).__name__}: {e}"
            got = None
        if got:
            break
        time.sleep(1.1)
    if got:
        lat, lon = float(got["lat"]), float(got["lon"])
        out[p["id"]] = [round(lat, 5), round(lon, 5)]
        placed = any(h.lower() in (got.get("display_name") or "").lower() for h in CITY_HINTS[p["city"]])
        report.append((p["id"], p["title"][:34], round(lat, 4), round(lon, 4), "OK" if placed else "CITY?", (got.get("display_name") or "")[:70]))
    else:
        report.append((p["id"], p["title"][:34], None, None, "MISS", err))
    time.sleep(1.1)

with open(os.path.join(BASE, "coords_raw.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)

for r in report:
    print(" | ".join(str(x) for x in r))
print("TOTAL", len(places), "FOUND", len(out))