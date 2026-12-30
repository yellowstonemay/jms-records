"""
Resolve artist profile pictures from the artist channels linked in the release
descriptions ("Follow <Artist>: @handle").

Step 1  read data/raw/details.json + src/data/jms.json and match every
        "Follow X:" block against the artists credited on that upload.
Step 2  open each artist channel page once and pull its avatar image.

Output : data/raw/avatars.json   { artistSlug: {handle, channelId, avatar, source} }
"""
import json, os, re, sys, time
import urllib.request, urllib.error
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, "data", "raw")
AVATAR_DIR = os.path.join(BASE, "public", "images", "artists")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_data import ARTIST_MERGES, slug as slugify  # noqa: E402  (one slug rule for files and artist pages)

H = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}

# horizontal whitespace only ([^\S\n]) so a header can never swallow the next line
FOLLOW = re.compile(
    r"(?im)^[^\S\n]*follow[^\S\n]+([^:\n]{1,60}?)[^\S\n]*(?:on[^\S\n]+youtube)?[^\S\n]*:[^\S\n]*([^\n]*)",
    re.UNICODE,
)
HANDLE = re.compile(r"@([\w.\-]+)", re.UNICODE)
YT_URL = re.compile(r"https?://(?:www\.)?youtube\.com/(@[\w.\-]+|channel/(UC[\w\-]{20,}))", re.UNICODE)
# the label itself is tagged on every upload, it is not an artist
IGNORED_HANDLES = {"jmsrecordsofficial", "jmsrecords"}


def norm(value):
    return re.sub(r"[^a-z0-9]+", "", (value or "").lower())


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=40).read().decode("utf-8", "ignore")


def collect_candidates():
    details = json.load(open(os.path.join(RAW, "details.json"), encoding="utf-8"))
    tracks = json.load(open(os.path.join(BASE, "src", "data", "jms.json"), encoding="utf-8"))["tracks"]
    by_id = {track["id"]: track for track in tracks}
    name_by_key = {}
    for track in tracks:
        for name in [*track["artists"], *track.get("remixers", [])]:
            name_by_key[norm(name)] = name

    candidates = {}
    for video_id, payload in details.items():
        track = by_id.get(video_id)
        if not track:
            continue
        desc = (payload or {}).get("desc") or ""
        if not desc or "follow" not in desc.lower():
            continue

        matches = list(FOLLOW.finditer(desc))
        for index, match in enumerate(matches):
            name, rest = match.group(1).strip(), match.group(2).strip()
            key = norm(name)
            artist_name = name_by_key.get(key)
            if not artist_name:
                continue
            # shorthand spellings share one artist page, so they share one avatar entry
            artist_name = ARTIST_MERGES.get(slugify(artist_name), artist_name)

            # only the text between this header and the next one belongs to this block,
            # otherwise a handle from the following artist leaks in
            end = matches[index + 1].start() if index + 1 < len(matches) else min(len(desc), match.end() + 200)
            block = desc[match.end() : end]

            url = YT_URL.search(block)
            if url:
                handle = url.group(1)
            else:
                found = HANDLE.search(rest) or HANDLE.search(block[:80])
                if not found:
                    continue
                handle = "@" + found.group(1)

            if handle.lower().lstrip("@").split("/")[0] in IGNORED_HANDLES:
                continue

            entry = candidates.setdefault(artist_name, {})
            entry[handle] = entry.get(handle, 0) + 1

    # most frequently tagged handle wins
    resolved = {}
    for artist_name, handles in candidates.items():
        resolved[artist_name] = max(handles.items(), key=lambda kv: kv[1])[0]
    return resolved, tracks


AVATAR_RE = re.compile(r'"avatar":\{"thumbnails":\[\{"url":"(https://yt3\.googleusercontent\.com/[^"]+)"')
CHANNEL_ID_RE = re.compile(r'"externalId":"(UC[\w\-]{20,})"')
CANONICAL_RE = re.compile(r'"canonicalBaseUrl":"/(@[\w.\-]+)"')


def upgrade(url):
    """Ask YouTube for a 240px square instead of whatever size the page happened to list."""
    return re.sub(r"=s\d+", "=s240", url, count=1)


def download(url, path):
    """Store the avatar locally: hotlinking 48 images trips YouTube's rate limiting and the
    browser then blocks the responses."""
    data = get_bytes(url)
    if not data or data[:3] not in (b"\xff\xd8\xff", b"\x89PN"):
        return False
    with open(path, "wb") as fh:
        fh.write(data)
    return True


def get_bytes(url):
    for attempt in range(4):
        try:
            response = urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=40)
            if response.headers.get("Content-Type", "").startswith("image/"):
                return response.read()
        except Exception:
            pass
        time.sleep(4 + attempt * 4)
    return None


def fetch_channel(entry):
    artist_name, handle = entry
    if handle.startswith("http"):
        url = handle
    else:
        url = "https://www.youtube.com/" + quote(handle, safe="@/")
    for attempt in range(4):
        try:
            html = get(url)
            avatar = AVATAR_RE.search(html)
            channel = CHANNEL_ID_RE.search(html)
            canonical = CANONICAL_RE.search(html)
            if not avatar:
                return artist_name, {"handle": handle, "avatar": None, "error": "no avatar in page"}
            return artist_name, {
                "handle": canonical.group(1) if canonical else handle,
                "channelId": channel.group(1) if channel else None,
                "avatar": upgrade(avatar.group(1)),
                "source": "youtube",
            }
        except urllib.error.HTTPError as exc:
            if exc.code in (404, 410):
                return artist_name, {"handle": handle, "avatar": None, "error": f"http {exc.code}"}
            time.sleep(6 + attempt * 6)
        except Exception as exc:
            time.sleep(3)
    return artist_name, {"handle": handle, "avatar": None, "error": "unreachable"}


def previous():
    """Avatars already resolved, so a renamed or temporarily unreachable channel keeps its picture."""
    path = os.path.join(RAW, "avatars.json")
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def dedupe_by_channel(out):
    """Two artists pointing at one channel means at least one guess is wrong — keep only the
    artist whose own name best matches the channel handle and drop the rest."""
    groups = {}
    for name, info in out.items():
        channel = info.get("channelId")
        if channel:
            groups.setdefault(channel, []).append(name)

    dropped = []
    for channel, names in groups.items():
        if len(names) < 2:
            continue
        handle = norm(out[names[0]].get("handle") or "")
        names.sort(key=lambda n: (norm(n) in handle, len(norm(n))), reverse=True)
        keeper = names[0]
        for other in names[1:]:
            if norm(other) in handle:
                continue  # genuinely a second alias for the same channel
            dropped.append((other, out[other].get("handle")))
            out.pop(other)
    return dropped


def main():
    resolved, tracks = collect_candidates()
    print(f"artists with a tagged channel: {len(resolved)} of {len({a for t in tracks for a in t['artists']})}", flush=True)

    out = {}
    with ThreadPoolExecutor(max_workers=5) as pool:
        for i, (artist_name, info) in enumerate(pool.map(fetch_channel, sorted(resolved.items()))):
            out[artist_name] = info
            if i % 10 == 0:
                print(i, artist_name, info.get("handle"), "ok" if info.get("avatar") else info.get("error"), flush=True)
            time.sleep(0.4)

    dropped = dedupe_by_channel(out)
    if dropped:
        print("dropped ambiguous channel matches:", dropped, flush=True)

    os.makedirs(AVATAR_DIR, exist_ok=True)
    saved = 0
    keep = previous()
    for artist_name, info in out.items():
        remote = info.get("avatar")
        if not remote:
            # a channel that vanished (404) or a hiccup must not cost a working avatar
            old = keep.get(artist_name) or {}
            if old.get("avatar") and os.path.exists(os.path.join(AVATAR_DIR, f"{slugify(artist_name)}.jpg")):
                out[artist_name] = {**old, "note": f"kept previous avatar ({info.get('error') or 'no avatar'})"}
                saved += 1
            continue
        relative = f"/images/artists/{slugify(artist_name)}.jpg"
        target = os.path.join(AVATAR_DIR, f"{slugify(artist_name)}.jpg")
        info["remote"] = remote
        if os.path.exists(target) and os.path.getsize(target) > 1000:
            info["avatar"] = relative
            saved += 1
            continue
        if download(remote, target):
            info["avatar"] = relative
            saved += 1
        else:
            info["avatar"] = None
            info["error"] = "download failed"

    json.dump(out, open(os.path.join(RAW, "avatars.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"saved {len(out)} channels, {saved} avatars stored locally in public/images/artists", flush=True)


if __name__ == "__main__":
    main()
