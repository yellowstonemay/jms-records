"""Pull BPM and key data from the JMS Records Fandom wiki.

The wiki keeps a song's tempo and key in the `BPM=` / `Key=` parameters of its
Infobox_Song template (with "Songs in <n> BPM" / "Songs in <key>" categories as a
fallback). Only a portion of the catalogue has been filled in over there, so the
output is a sparse lookup rather than a full table.

Writes data/raw/wiki_songs.json, consumed by scripts/build_data.py.
"""

import datetime
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, "data", "raw")
API = "https://junometrixsounds-records.fandom.com/api.php"
USER_AGENT = "JMSRecordsWebsiteBuilder/1.0 (label website data sync)"

SONG_TEMPLATE = re.compile(r"\{\{\s*Infobox[ _]?Song", re.I)
# artist pages embed their discography's song infoboxes, so they match the template too
ARTIST_TEMPLATE = re.compile(r"^\s*\{\{\s*Infobox[ _]?Artist", re.I)
CATEGORY_BPM = re.compile(r"\[\[Category:Songs in (\d+) BPM\]\]")
CATEGORY_KEY = re.compile(r"\[\[Category:Songs in ([^\]|]+?)\]\]")
VIDEO_ID = re.compile(r"(?:watch\?v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})")
LINK = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")
NOTE = "A-G"


def api(params):
    query = dict(params)
    query["format"] = "json"
    url = API + "?" + urllib.parse.urlencode(query)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.load(response)
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))
    return {}


def all_page_titles():
    titles, cursor = [], None
    while True:
        params = {"action": "query", "list": "allpages", "aplimit": "500", "apnamespace": "0"}
        if cursor:
            params["apcontinue"] = cursor
        data = api(params)
        titles += [page["title"] for page in data["query"]["allpages"]]
        cursor = data.get("continue", {}).get("apcontinue")
        if not cursor:
            return titles


def page_texts(titles, batch=20):
    texts = {}
    for start in range(0, len(titles), batch):
        chunk = titles[start : start + batch]
        data = api(
            {
                "action": "query",
                "prop": "revisions",
                "rvprop": "content",
                "rvslots": "main",
                "titles": "|".join(chunk),
            }
        )
        for page in data["query"]["pages"].values():
            if "revisions" not in page:
                continue
            texts[page["title"]] = page["revisions"][0]["slots"]["main"]["*"]
        time.sleep(0.2)
    return texts


def field(text, name):
    match = re.search(r"\|\s*" + name + r"\s*=\s*([^|\n}]*)", text)
    return match.group(1).strip() if match else ""


def normalize_key(value):
    """'*D# minor' -> 'D♯ Minor'. Timeline notes and bullet markers are dropped."""
    value = re.sub(r"\([^)]*\)", "", value).replace("*", " ")
    value = value.replace("#", "♯").strip()
    value = re.sub(r"\b([A-G])b(?=\s|$)", r"\1♭", value)
    value = re.sub(r"\s+", " ", value).strip()
    if not value:
        return None
    note, _, mode = value.partition(" ")
    note = note[:1].upper() + note[1:]
    if not re.fullmatch(r"[A-G][♯♭]?", note):
        return None
    if not mode:
        return note
    mode = mode.capitalize()
    return f"{note} {mode}".strip()


def normalize_bpm(value):
    match = re.search(r"\d{2,3}", value or "")
    if not match:
        return None
    bpm = int(match.group(0))
    return bpm if 40 <= bpm <= 300 else None


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    titles = all_page_titles()
    texts = page_texts(titles)
    print(f"pages {len(texts)}")

    songs = []
    for title, text in texts.items():
        if not SONG_TEMPLATE.search(text) or ARTIST_TEMPLATE.search(text):
            continue  # artists, genres, genre lists, compilations ...
        bpm = normalize_bpm(field(text, "BPM"))
        key = normalize_key(field(text, "Key"))
        if not bpm:
            found = CATEGORY_BPM.findall(text)
            bpm = int(found[0]) if found else None
        if not key:
            found = [c.strip() for c in CATEGORY_KEY.findall(text) if "BPM" not in c]
            key = normalize_key(found[0]) if found else None
        if not bpm and not key:
            continue

        artists = []
        credit = field(text, "Artist")
        for target, label in LINK.findall(credit):
            artists.append((label or target).strip())
        if not artists and credit:
            artists = [re.sub(r"[\[\]*]", "", credit).strip()]

        video = VIDEO_ID.search(field(text, "YouTube") or field(text, "Youtube") or "")
        songs.append(
            {
                "page": title,
                "url": "https://junometrixsounds-records.fandom.com/wiki/"
                + urllib.parse.quote(title.replace(" ", "_")),
                "name": field(text, "Name") or title,
                "artists": artists,
                "bpm": bpm,
                "key": key,
                "videoId": video.group(1) if video else None,
            }
        )

    songs.sort(key=lambda s: s["page"])
    os.makedirs(RAW, exist_ok=True)
    payload = {
        "generated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"),
        "source": "https://junometrixsounds-records.fandom.com/wiki/JMS_Records_Wiki",
        "songs": songs,
    }
    with open(os.path.join(RAW, "wiki_songs.json"), "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=1)

    print(f"songs with tempo or key {len(songs)}")
    print("with bpm", sum(1 for s in songs if s["bpm"]))
    print("with key", sum(1 for s in songs if s["key"]))


if __name__ == "__main__":
    main()
