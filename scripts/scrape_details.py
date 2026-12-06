"""
Scrape the JMS Records YouTube channel.

Step 1  walk the /videos tab (innertube continuations) to collect every upload:
        video id, display title, view count and relative age.
Step 2  open each watch page to grab the full description plus the exact
        publication date from the microformat metadata.

Output : .tmp/yt_all.json, .tmp/details.json
"""
import json, os, re, time
import urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

BASE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".tmp")
RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "raw")
CHANNEL = "https://www.youtube.com/@JMSRecordsOfficial/videos"
H = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}


def get(url, data=None):
    headers = dict(H)
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers)
    return urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "ignore")


def find(obj, key):
    out = []

    def walk(node):
        if isinstance(node, dict):
            if key in node:
                out.append(node[key])
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(obj)
    return out


def scrape_catalog():
    html = get(CHANNEL)
    api_key = re.search(r'"INNERTUBE_API_KEY":"([^"]+)"', html).group(1)
    client_version = re.search(r'"INNERTUBE_CLIENT_VERSION":"([^"]+)"', html).group(1)
    initial = json.loads(re.search(r"var ytInitialData = (\{.*?\});</script>", html, re.S).group(1))

    videos, seen = [], set()

    def collect(payload):
        for lockup in find(payload, "lockupViewModel"):
            vid = lockup.get("contentId")
            if not vid or vid in seen:
                continue
            seen.add(vid)
            meta = lockup.get("metadata", {}).get("lockupMetadataViewModel", {})
            rows = []
            for row in meta.get("metadata", {}).get("contentMetadataViewModel", {}).get("metadataRows", []):
                for part in row.get("metadataParts", []):
                    rows.append(part.get("text", {}).get("content") or "")
            length = ""
            overlays = lockup.get("contentImage", {}).get("thumbnailViewModel", {}).get("overlays", [])
            for overlay in overlays:
                badges = overlay.get("thumbnailBottomOverlayViewModel", {}).get("badges", [])
                if badges:
                    text = badges[0].get("thumbnailBadgeViewModel", {}).get("text")
                    if text and ":" in text:
                        length = text
            videos.append(
                {
                    "id": vid,
                    "title": meta.get("title", {}).get("content"),
                    "rows": rows,
                    "views": rows[0] if rows else "",
                    "age": rows[1] if len(rows) > 1 else "",
                    "length": length,
                }
            )

    collect(initial)
    tokens = find(initial, "continuationCommand")
    token = tokens[0]["token"] if tokens else None
    while token:
        body = json.dumps(
            {
                "context": {"client": {"clientName": "WEB", "clientVersion": client_version, "hl": "en", "gl": "US"}},
                "continuation": token,
            }
        ).encode()
        payload = json.loads(get(f"https://www.youtube.com/youtubei/v1/browse?key={api_key}", body))
        collect(payload)
        tokens = find(payload, "continuationCommand")
        token = tokens[0]["token"] if tokens else None
        time.sleep(0.2)

    json.dump(videos, open(os.path.join(BASE, "yt_all.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("catalog:", len(videos), flush=True)
    return videos


def previous_details():
    """Watch pages already scraped, so a single new upload does not re-fetch the catalogue."""
    for base in (BASE, RAW):
        path = os.path.join(base, "details.json")
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
        out = {}
        for vid, payload in data.items():
            if isinstance(payload, list):  # older snapshot shape: [id, payload]
                payload = payload[1] if len(payload) > 1 else {}
            if isinstance(payload, dict) and payload.get("date"):
                out[vid] = payload
        return out
    return {}


def scrape_details(videos, full=False):
    previous = {} if full else previous_details()
    out = {v["id"]: previous[v["id"]] for v in videos if v["id"] in previous}
    pending = [v for v in videos if v["id"] not in out]
    print(f"details: {len(out)} cached, {len(pending)} to fetch", flush=True)

    def fetch(video):
        vid = video["id"]
        last_error = None
        for attempt in range(4):
            try:
                html = get(f"https://www.youtube.com/watch?v={vid}")
                match = re.search(r'"shortDescription":"(.*?)","isCrawlable"', html, re.S)
                desc = json.loads('"' + match.group(1) + '"') if match else ""
                date = re.search(r'"uploadDate":"([^"]+)"', html) or re.search(
                    r'itemprop="datePublished" content="([^"]+)"', html
                )
                return vid, {"desc": desc, "date": date.group(1) if date else None}
            except urllib.error.HTTPError as exc:
                last_error = exc
                if exc.code == 429:  # rate limited — back off and try again
                    time.sleep(8 + attempt * 8)
                    continue
                break
            except Exception as exc:  # keep going, one bad video must not stop the run
                last_error = exc
                time.sleep(2)
        return vid, {"desc": "", "date": None, "error": str(last_error)}

    with ThreadPoolExecutor(max_workers=6) as pool:
        for vid, payload in pool.map(fetch, pending):
            out[vid] = payload

    os.makedirs(BASE, exist_ok=True)
    json.dump(out, open(os.path.join(BASE, "details.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("details:", len(out), flush=True)
    return out


def main():
    import sys

    os.makedirs(BASE, exist_ok=True)
    if "--catalog-only" in sys.argv:
        scrape_catalog()
        return
    videos = scrape_catalog()
    scrape_details(videos, full="--full" in sys.argv)


if __name__ == "__main__":
    main()
