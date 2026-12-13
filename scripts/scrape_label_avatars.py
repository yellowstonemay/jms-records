"""Resolve profile pictures for the labels JMS co-releases with.

Partners and their handles live in LABEL_PARTNERS in scripts/build_data.py. For a
partner without a handle the channel is looked up by name with YouTube's channel
filter. The avatar is downloaded into public/images/labels/ — hotlinking
yt3.googleusercontent.com gets blocked after a few dozen requests, and serving the
files locally keeps the build offline-friendly.

Output : data/raw/label_avatars.json   { slug: {handle, channelId, avatar} }

Run before scripts/build_data.py.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, "data", "raw")
IMAGE_DIR = os.path.join(BASE, "public", "images", "labels")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_data import LABEL_PARTNERS  # noqa: E402  (shares the partner registry)

H = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}

AVATAR_RE = re.compile(r'"avatar":\{"thumbnails":\[\{"url":"(https://yt3\.googleusercontent\.com/[^"]+)"')
CHANNEL_ID_RE = re.compile(r'"externalId":"(UC[\w\-]{20,})"')
CANONICAL_RE = re.compile(r'"canonicalBaseUrl":"/(@[\w.\-]+)"')
CHANNEL_HIT = re.compile(r'"channelRenderer":\{"channelId":"(UC[\w\-]{20,})","title":\{"simpleText":"([^"]+)"')
# YouTube's "channel" result filter
CHANNEL_FILTER = "EgIQAg%3D%3D"


def fetch_bytes(url):
    request = urllib.request.Request(url, headers=H)
    return urllib.request.urlopen(request, timeout=40).read()


def get(url):
    return fetch_bytes(url).decode("utf-8", "ignore")


def upgrade(url):
    """Ask YouTube for a 240px square instead of whatever size the page listed."""
    return re.sub(r"=s\d+", "=s240", url, count=1)


def find_channel(name):
    """Search YouTube's channel filter and keep the closest title match."""
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(name) + "&sp=" + CHANNEL_FILTER
    hits = CHANNEL_HIT.findall(get(url))
    wanted = re.sub(r"[^a-z0-9]", "", name.lower())
    for channel_id, title in hits:
        if re.sub(r"[^a-z0-9]", "", title.lower()) == wanted:
            return {"channelId": channel_id, "title": title}
    return {"channelId": hits[0][0], "title": hits[0][1]} if hits else None


def resolve(partner):
    handle = partner.get("handle")
    if handle:
        html = get(f"https://www.youtube.com/{handle}")
    else:
        found = find_channel(partner["name"])
        if not found:
            return None
        html = get(f"https://www.youtube.com/channel/{found['channelId']}")

    avatar = AVATAR_RE.search(html)
    if not avatar:
        return None
    canonical = CANONICAL_RE.search(html)
    channel_id = CHANNEL_ID_RE.search(html)
    return {
        "handle": ("@" + canonical.group(1).lstrip("@")) if canonical else handle,
        "channelId": channel_id.group(1) if channel_id else None,
        "avatarUrl": upgrade(avatar.group(1)),
    }


def previous():
    """Avatars already resolved, so a transient channel lookup failure keeps the old picture."""
    path = os.path.join(RAW, "label_avatars.json")
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    os.makedirs(IMAGE_DIR, exist_ok=True)

    partners = {}
    for entry in LABEL_PARTNERS.values():
        partners.setdefault(entry["slug"], {"slug": entry["slug"], "name": entry["name"], "handle": entry["handle"]})

    keep = previous()
    out = {slug: info for slug, info in keep.items() if slug in partners}
    for slug, partner in sorted(partners.items()):
        try:
            resolved = resolve(partner)
        except Exception as error:  # one unreachable channel must not sink the run
            print(f"  ! {partner['name']}: {error}" + (" (keeping last avatar)" if slug in out else ""), flush=True)
            continue
        if not resolved:
            print(f"  ! {partner['name']}: no avatar found" + (" (keeping last avatar)" if slug in out else ""), flush=True)
            continue

        path = os.path.join(IMAGE_DIR, f"{slug}.jpg")
        data = fetch_bytes(resolved.pop("avatarUrl"))
        if data[:3] not in (b"\xff\xd8\xff", b"\x89PN"):
            print(f"  ! {partner['name']}: avatar was not an image", flush=True)
            continue
        with open(path, "wb") as handle:
            handle.write(data)
        resolved["avatar"] = f"/images/labels/{slug}.jpg"
        out[slug] = resolved
        print(f"  + {partner['name']} -> {resolved['avatar']} ({resolved.get('handle')})", flush=True)

    os.makedirs(RAW, exist_ok=True)
    with open(os.path.join(RAW, "label_avatars.json"), "w", encoding="utf-8") as handle:
        json.dump(out, handle, ensure_ascii=False, indent=1)
    print(f"labels with avatars: {len(out)} / {len(partners)}")


if __name__ == "__main__":
    main()
