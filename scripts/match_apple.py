"""
Find Apple Music pages for uploads whose description never yielded one.

Most JMS uploads link a smart link that lists the stores. When a release is
distributed *after* the upload (or the smart link is stale) the page never
mentions Apple at all, so the site falls back to a search button. This stage
asks the public iTunes catalogue instead, and only accepts a result when both
the track name and a credited artist match exactly, so it cannot attach the
wrong release.

Incremental: matches are cached in data/raw/apple_matches.json. A track that
was searched and found nothing is remembered as checked, so repeat runs only
look at new uploads. Pass --refresh to search everything again.

Inputs : .tmp/yt_all.json, src/data/jms.json
Output : data/raw/apple_matches.json  { videoId: {url, albumId, artwork, ...} }
"""
import json, os, re, sys, time, unicodedata
import urllib.request, urllib.parse
from datetime import date

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = os.path.join(BASE, ".tmp")
RAW = os.path.join(BASE, "data", "raw")
SEARCH = "https://itunes.apple.com/search?term={}&entity=song&limit=15"
# the public search endpoint allows roughly 20 requests a minute
DELAY = 3.1
H = {"User-Agent": "Mozilla/5.0 (compatible; jms-records-site/1.0)"}


def norm(text):
    """Lowercase, fold accents, spell out &, and keep parenthesised text so
    "Song (X Remix)" can never match plain "Song"."""
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def has_tokens(haystack, needle):
    """True when needle appears in haystack as a whole run of words."""
    hay, need = haystack.split(), needle.split()
    if not need:
        return False
    span = len(need)
    return any(hay[i : i + span] == need for i in range(len(hay) - span + 1))


def credits_of(track):
    names = []
    for entry in track.get("artists") or []:
        names.append(entry)
    if track.get("artistLabel"):
        names.append(track["artistLabel"])
    names.extend(track.get("features") or [])
    return [norm(name) for name in names if name]


def search(term):
    url = SEARCH.format(urllib.parse.quote(term))
    request = urllib.request.Request(url, headers=H)
    with urllib.request.urlopen(request, timeout=40) as response:
        return json.loads(response.read().decode("utf-8", "ignore")).get("results", [])


TRACKING = re.compile(r"[?&](?:uo|at|ct|app|ls|itscg|itsct|mzprt|ign-itscg)=[^&]*")


def clean_store_url(url):
    """Drop iTunes tracking params but keep ?i=<trackId>, so an EP links to the song, not the album."""
    url = TRACKING.sub("", url or "")
    return re.sub(r"\?$", "", url)


def match(track, results):
    want = norm(track.get("title"))
    credits = credits_of(track)
    for item in results:
        if norm(item.get("trackName")) != want:
            continue
        artist = norm(item.get("artistName"))
        if not artist:
            continue
        if not any(has_tokens(artist, credit) for credit in credits if credit):
            continue
        collection = str(item.get("collectionId") or "")
        if not collection:
            continue
        return {
            "url": clean_store_url(item.get("trackViewUrl") or item.get("collectionViewUrl")),
            "albumId": collection,
            "trackId": str(item.get("trackId") or ""),
            "artwork": (item.get("artworkUrl100") or "").replace("/100x100bb.jpg", "/1000x1000bb.jpg"),
            "matchedArtist": item.get("artistName"),
            "matchedTitle": item.get("trackName"),
            "collection": item.get("collectionName"),
        }
    return None


def load_previous(refresh):
    if refresh:
        return {}
    path = os.path.join(RAW, "apple_matches.json")
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def save(out):
    os.makedirs(RAW, exist_ok=True)
    with open(os.path.join(RAW, "apple_matches.json"), "w", encoding="utf-8") as handle:
        json.dump(out, handle, ensure_ascii=False, indent=1)


def main():
    refresh = "--refresh" in sys.argv
    tracks = json.load(open(os.path.join(BASE, "src", "data", "jms.json"), encoding="utf-8"))["tracks"]
    previous = load_previous(refresh)
    out = dict(previous)

    pending = [
        track
        for track in tracks
        if not track["links"].get("appleMusic") and track["id"] not in previous
    ]
    print(f"apple lookups: {len(out)} cached, {len(pending)} to search", flush=True)

    for index, track in enumerate(pending, 1):
        term = f"{track['artistLabel']} {track['title']}"
        try:
            found = match(track, search(term))
        except Exception as error:  # a failed lookup must not stop the run
            print(f"  ! {track['slug']}: {error}", flush=True)
            time.sleep(DELAY)
            continue
        if found:
            out[track["id"]] = found
            print(f"  + {track['slug']} -> {found['url']}", flush=True)
        else:
            out[track["id"]] = {"checked": str(date.today()), "url": None}
        if index % 25 == 0:
            print(f"  ... {index}/{len(pending)}", flush=True)
            save(out)  # keep progress if the run is interrupted
        time.sleep(DELAY)

    save(out)

    hits = sum(1 for entry in out.values() if entry.get("url"))
    print(f"saved {len(out)} rows, {hits} with a match", flush=True)


if __name__ == "__main__":
    main()
