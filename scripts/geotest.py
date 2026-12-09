import urllib.request, urllib.parse, json, sys

q = "Canton Tower, Guangzhou"
url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({
    "q": q, "format": "json", "limit": 1, "countrycodes": "cn", "accept-language": "en"
})
req = urllib.request.Request(url, headers={"User-Agent": "china-trip-planner/1.0 (personal itinerary)"})
try:
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.load(r)
    print("OK", json.dumps(data[:1], ensure_ascii=False)[:500])
except Exception as e:
    print("ERR", type(e).__name__, e)