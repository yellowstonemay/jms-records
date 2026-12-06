"""
Resolve streaming links and cover art for every JMS Records upload.

Stage 1: follow the "Listen on all platforms" smart links (ffm.to / too.fm / linkfire)
         found in the YouTube descriptions and record every store destination.
Stage 2: use those destinations plus the iTunes lookup / Spotify oEmbed APIs to find
         the best available cover art for each track.

Inputs : .tmp/yt_all.json, .tmp/details.json (descriptions)
Output : .tmp/links.json
"""
import json, os, re, time
import urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, ".tmp")
RAW = os.path.join(ROOT, "data", "raw")
H = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}

SMART = re.compile(r"https?://(?:ffm\.to|too\.fm|linkfire\.com)/[^\s\"'<>)]+")
SPOTIFY = re.compile(r"https?://open\.spotify\.com/(?:intl-[a-z]+/)?(track|album)/([A-Za-z0-9]+)")
APPLE = re.compile(r"https?://(?:geo\.)?(?:music\.apple\.com|itunes\.apple\.com)/[a-z]{2}/album/[^\"'<>\s]*?/(\d+)")
YTMUSIC = re.compile(r"https?://music\.youtube\.com/[^\s\"'<>)]+")


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=40)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


opener = urllib.request.build_opener(NoRedirect)


def resolve_smartlink(url):
    out = {}
    try:
        page = get(url).read().decode("utf-8", "ignore")
    except Exception as e:
        return {"error": str(e)}
    anchors = re.findall(r'<a service="([^"]+)"[^>]*href="(https://api\.ffm\.to/sl/e/[^"]+)"', page)
    for service, href in anchors:
        href = href.replace("&amp;", "&")
        try:
            opener.open(urllib.request.Request(href, headers=H), timeout=40)
        except urllib.error.HTTPError as e:
            loc = e.headers.get("Location")
            if loc:
                out[service] = loc
        except Exception:
            pass
    return out


def load_descriptions():
    """Descriptions come from the details snapshot, wherever it currently lives."""
    for base in (BASE, RAW):
        path = os.path.join(base, "details.json")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as handle:
                data = json.load(handle)
            return {
                vid: payload[1] if isinstance(payload, list) and len(payload) > 1 else payload
                for vid, payload in data.items()
            }
    raise SystemExit("missing details.json — run scripts/scrape_details.py first")


def main():
    os.makedirs(BASE, exist_ok=True)
    videos = json.load(open(os.path.join(BASE, "yt_all.json"), encoding="utf-8"))
    descs = load_descriptions()

    jobs, seen = [], set()
    for v in videos:
        d = (descs.get(v["id"]) or {}).get("desc", "") or ""
        m = SMART.search(d)
        if m and v["id"] not in seen:
            seen.add(v["id"])
            jobs.append((v["id"], m.group(0)))

    print(f"smart links to resolve: {len(jobs)}", flush=True)
    with ThreadPoolExecutor(max_workers=6) as ex:
        resolved = dict(zip([j[0] for j in jobs], ex.map(lambda j: resolve_smartlink(j[1]), jobs)))

    result = {}
    for v in videos:
        vid = v["id"]
        d = (descs.get(v["id"]) or {}).get("desc", "") or ""
        entry = {"smart": resolved.get(vid, {}), "descSpotify": None, "descApple": None, "ytMusic": None, "artwork": None}
        sp = SPOTIFY.search(d)
        if sp:
            entry["descSpotify"] = {"kind": sp.group(1), "id": sp.group(2)}
        smart = entry["smart"] or {}
        ap = APPLE.search(smart.get("apple") or smart.get("itunes") or "")
        if ap:
            entry["descApple"] = ap.group(1)
        ym = YTMUSIC.search(d)
        if ym:
            entry["ytMusic"] = ym.group(0)
        result[vid] = entry

    album_ids = sorted({e["descApple"] for e in result.values() if e["descApple"]})
    print(f"apple albums: {len(album_ids)}", flush=True)
    artwork = {}
    for i in range(0, len(album_ids), 40):
        chunk = album_ids[i : i + 40]
        url = "https://itunes.apple.com/lookup?id=" + ",".join(chunk) + "&entity=song"
        try:
            data = json.loads(get(url).read().decode("utf-8", "ignore"))
            for item in data.get("results", []):
                cid = str(item.get("collectionId"))
                if cid in chunk and cid not in artwork:
                    artwork[cid] = {
                        "collection": item.get("collectionName"),
                        "artwork": item.get("artworkUrl100"),
                    }
        except Exception as e:
            print("itunes batch failed", e, flush=True)
        time.sleep(0.4)

    for vid, e in result.items():
        e["artwork"] = artwork.get(e["descApple"]) if e["descApple"] else None

    sp_ids = [
        (vid, e["descSpotify"])
        for vid, e in result.items()
        if e["descSpotify"] and not (e.get("artwork") or {}).get("artwork")
    ]
    print(f"spotify oembed lookups: {len(sp_ids)}", flush=True)

    def oembed(item):
        vid, sp = item
        url = f"https://open.spotify.com/oembed?url=https://open.spotify.com/{sp['kind']}/{sp['id']}"
        try:
            d = json.loads(get(url).read().decode("utf-8", "ignore"))
            return vid, {"title": d.get("title"), "thumb": d.get("thumbnail_url")}
        except Exception:
            return vid, None

    with ThreadPoolExecutor(max_workers=6) as ex:
        for vid, res in ex.map(oembed, sp_ids):
            if res:
                result[vid]["spotifyArt"] = res

    json.dump(result, open(os.path.join(BASE, "links.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    have = sum(1 for e in result.values() if e.get("artwork") or e.get("spotifyArt"))
    print("saved", len(result), "with art", have, flush=True)


if __name__ == "__main__":
    main()
