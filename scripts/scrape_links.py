"""
Resolve streaming links and cover art for every JMS Records upload.

Stage 1: follow the "Listen on all platforms" smart links (ffm.to / too.fm /
         toolost.fm / toolost.com / linkfire) found in the YouTube descriptions
         and record every store destination.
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

# hosts JMS uses for smart links. toolost.* is the distributor's own domain, too.fm and
# ffm.to are the same feature.fm pages under different short hosts.
SMART_HOSTS = r"(?:ffm\.to|too\.fm|toolost\.fm|toolost\.com|linkfire\.com|lnk\.to|hyperfollow\.com)"
SMART = re.compile(r"https?://(?:[a-z0-9-]+\.)*" + SMART_HOSTS + r"/[^\s\"'<>)]+", re.I)
# fallback: whatever the label pasted after "Listen on all platforms", even on a host we
# do not know yet, so a brand-new provider still gets attempted
LISTEN_LINE = re.compile(r"Listen on all platforms:?[^\n]*\n\s*(https?://[^\s\"'<>)]+)", re.I)
SPOTIFY = re.compile(r"https?://open\.spotify\.com/(?:intl-[a-z]+/)?(track|album)/([A-Za-z0-9]+)")
APPLE = re.compile(r"https?://(?:geo\.)?(?:music\.apple\.com|itunes\.apple\.com)/[a-z]{2}/album/[^\"'<>\s]*?/(\d+)")
# some descriptions paste the store page itself instead of (or as well as) a smart link
DESC_APPLE = re.compile(r"https?://(?:geo\.)?(?:music\.apple\.com|itunes\.apple\.com)/[a-z]{2}/album/[^\s\"'<>)]+")
YTMUSIC = re.compile(r"https?://music\.youtube\.com/[^\s\"'<>)]+")
# a pre-save link resolves to an OAuth handshake, not a playable store page
AUTH_URL = re.compile(
    r"(?:accounts\.spotify\.com|accounts\.google\.com|/authorize|/oauth|login\.tidal\.com|"
    r"connect\.deezer\.com|amazon\.com/ap/oa|secure\.soundcloud\.com|anghami\.com/login|boomplay\.com/oauth)",
    re.I,
)


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=40)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


opener = urllib.request.build_opener(NoRedirect)


def resolve_smartlink(url):
    """Return {service: store url}. Pre-save links report {"presave": True} instead of stores."""
    out = {}
    try:
        page = get(url).read().decode("utf-8", "ignore")
    except Exception as e:
        return {"error": str(e)}
    anchors = re.findall(r'<a service="([^"]+)"[^>]*href="(https://api\.ffm\.to/sl/e/[^"]+)"', page)
    presave = False
    for service, href in anchors:
        href = href.replace("&amp;", "&")
        if "/sl/e/ps/" in href:  # the release is not out yet
            presave = True
            continue
        try:
            opener.open(urllib.request.Request(href, headers=H), timeout=40)
        except urllib.error.HTTPError as e:
            loc = e.headers.get("Location")
            if loc and not AUTH_URL.search(loc):
                out[service] = loc
        except Exception:
            pass
    if presave and not out:
        return {"presave": True}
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


def smart_url(desc):
    """The smart link in a description, on a known host or right after the listen heading."""
    if not desc:
        return None
    m = SMART.search(desc)
    if m:
        return m.group(0)
    m = LISTEN_LINE.search(desc)
    if not m:
        return None
    url = m.group(1)
    # some uploads paste the store page itself under that heading; those are read directly
    if SPOTIFY.match(url) or APPLE.match(url) or "youtube.com" in url or "youtu.be" in url:
        return None
    return url


def main():
    os.makedirs(BASE, exist_ok=True)
    videos = json.load(open(os.path.join(BASE, "yt_all.json"), encoding="utf-8"))
    descs = load_descriptions()

    jobs, seen = [], set()
    for v in videos:
        url = smart_url((descs.get(v["id"]) or {}).get("desc", ""))
        if url and v["id"] not in seen:
            seen.add(v["id"])
            jobs.append((v["id"], url))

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
        if smart.get("presave"):
            entry["presave"] = True
        ap = APPLE.search(smart.get("apple") or smart.get("itunes") or "")
        if ap:
            entry["descApple"] = ap.group(1)
        # the upload may link the album page directly instead of going through a smart link
        direct_apple = DESC_APPLE.search(d)
        if direct_apple:
            entry["descAppleUrl"] = direct_apple.group(0)
            direct_id = APPLE.search(direct_apple.group(0))
            if direct_id and not entry["descApple"]:
                entry["descApple"] = direct_id.group(1)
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

    sp_ids = []
    for vid, e in result.items():
        if (e.get("artwork") or {}).get("artwork"):
            continue
        target = e["descSpotify"]
        if not target:
            # the smart link resolved to Spotify even though the description never pasted it
            smart_spotify = SPOTIFY.search(((e.get("smart") or {}).get("spotify")) or "")
            if smart_spotify:
                target = {"kind": smart_spotify.group(1), "id": smart_spotify.group(2)}
        if target:
            sp_ids.append((vid, target))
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
