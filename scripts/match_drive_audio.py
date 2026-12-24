"""
Point the download button at the label's own Google Drive masters.

N30-Arctrux compiled every JMS master into one shared Drive folder named
"<Artist> - <Title> ｜ <Genre> ｜ <Release>.mp3". This stage lists that public
folder, matches each file to a catalogue track and records the direct download
URL, so build_data.py can offer it as the track's MP3.

Nothing is downloaded: the site links straight at Drive. Files the matcher
cannot place confidently are reported instead of guessed, so a wrong master
never ends up on the wrong song.

    python scripts/match_drive_audio.py                 # use the default folder
    python scripts/match_drive_audio.py <folder-url-or-id>

Output : data/raw/drive_audio.json  { videoId: {fileId, name, url} }
"""
import html
import json
import os
import re
import sys
import urllib.request

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(BASE, "data", "raw")
DATA = os.path.join(BASE, "src", "data", "jms.json")

# "(N30-Arctrux) All JMS songs"
DEFAULT_FOLDER = "1vcMMAVAyl-NkNsKvq44fm_Rp7_SjhAk8"
# the direct endpoint; drive.google.com/uc only 303s to this one
DOWNLOAD = "https://drive.usercontent.google.com/download?id={}&export=download&confirm=t"

H = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    "Accept-Language": "en-US,en;q=0.9",
}

ENTRY = re.compile(
    r'href="https://drive\.google\.com/file/d/([A-Za-z0-9_-]{20,})/[^"]*"[^>]*>.*?'
    r'<div class="flip-entry-title">(.*?)</div>',
    re.S,
)
AUDIO_EXTENSIONS = (".mp3", ".wav", ".m4a", ".flac", ".aac", ".ogg", ".opus")
# separators the compiler used: fullwidth bar, division slash, plain pipe
SEPARATORS = ("\uff5c", "\u29f8", "\u2223", "|")
NOISE = re.compile(
    r"\b(official|audio|lyrics?|video|visuali[sz]er|hd|hq|4k|explicit|clean|"
    r"premiere|out now|free download|jms|records?|release)\b",
    re.I,
)


def normalize(text):
    import unicodedata

    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def loose(text):
    return NOISE.sub(" ", normalize(text)).strip()


def folder_id(value):
    match = re.search(r"/folders/([A-Za-z0-9_-]{20,})", value or "")
    return match.group(1) if match else (value or DEFAULT_FOLDER)


def list_folder(fid):
    """Every file in a folder shared with "anyone with the link", name and id."""
    url = f"https://drive.google.com/embeddedfolderview?id={fid}#list"
    request = urllib.request.Request(url, headers=H)
    with urllib.request.urlopen(request, timeout=60) as response:
        page = response.read().decode("utf-8", "ignore")
    found = []
    for file_id, raw_name in ENTRY.findall(page):
        name = html.unescape(raw_name).strip()
        if os.path.splitext(name)[1].lower() in AUDIO_EXTENSIONS:
            found.append({"fileId": file_id, "name": name})
    return found


def tidy_name(name):
    """'A15 - Out of Here ｜ Bass House ｜ [JMS Release].mp3' -> 'A15 - Out of Here'."""
    stem = os.path.splitext(name)[0]
    for separator in SEPARATORS:
        if separator in stem:
            stem = stem.split(separator)[0]
            break
    # release tags in square brackets are not part of the song title
    stem = re.sub(r"\s*\[[^\]]*\]\s*", " ", stem)
    return re.sub(r"\s{2,}", " ", stem).strip()


def has_tokens(haystack, needle):
    """Whole-word containment, so 'dreams' cannot match inside 'daydreams'."""
    hay, need = haystack.split(), needle.split()
    if not need:
        return False
    span = len(need)
    return any(hay[i : i + span] == need for i in range(len(hay) - span + 1))


def credits_of(track):
    names = list(track.get("artists") or [])
    if track.get("artistLabel"):
        names.append(track["artistLabel"])
    names.extend(track.get("features") or [])
    return [normalize(name) for name in names if name]


def titles_of(track):
    """The store title plus the upload's own wording, so a renamed title still finds its master."""
    names = [track["title"], *(track.get("titleAliases") or [])]
    return [normalize(name) for name in names if name]


def release_hints(name):
    """Release wording a filename carries, e.g. '[Upcoming JMS Release]' or '| Brostep | JMS Release'."""
    stem = os.path.splitext(name)[0]
    hints = [normalize(chunk) for chunk in re.findall(r"\[([^\]]*)\]", stem)]
    for separator in SEPARATORS:
        if separator in stem:
            hints.extend(normalize(chunk) for chunk in stem.split(separator)[1:])
            break
    return [hint for hint in hints if hint]


def identify(file_name, tracks, by_title):
    """Return (track, how) or (None, reason). Never guesses between candidates."""
    base = tidy_name(file_name)
    haystack = loose(base)
    hints = release_hints(file_name)

    # "Artist - Title": try every hyphen split so titles that contain " - " still work
    parts = [match.start() for match in re.finditer(r"\s+-\s+", base)]
    for cut in parts:
        left = normalize(base[:cut])
        right = normalize(base[cut + 3 :])
        if not left or not right:
            continue
        hits = [
            track
            for track in tracks
            if right in titles_of(track) and any(left == credit or left in credit for credit in credits_of(track))
        ]
        if len(hits) == 1:
            return hits[0], "artist + title"
        if len(hits) > 1:
            # the same song uploaded twice differs only by release tag, which the
            # filename spells out, so use that to pick the right upload
            tagged = [track for track in hits if normalize(track.get("release")) in hints]
            if len(tagged) == 1:
                return tagged[0], "artist + title + release"
            return None, f"ambiguous artist+title: {', '.join(t['slug'] for t in hits[:3])}"

    wanted = by_title.get(normalize(base))
    if wanted and len(wanted) == 1:
        return wanted[0], "title"
    if wanted:
        return None, f"ambiguous title: {', '.join(t['slug'] for t in wanted[:3])}"

    # last resort: a title appearing as whole words somewhere in the name
    partial = [
        track
        for track in tracks
        if any(loose(name) and has_tokens(haystack, loose(name)) for name in [track["title"], *(track.get("titleAliases") or [])])
    ]
    if len(partial) == 1:
        return partial[0], "title inside name"
    if len(partial) > 1:
        return None, f"ambiguous: {', '.join(t['slug'] for t in partial[:3])}"
    return None, "no match"


def main():
    # filenames use fullwidth bars, which the Windows console cannot encode
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")

    folder = folder_id(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_FOLDER)
    tracks = json.load(open(DATA, encoding="utf-8"))["tracks"]
    by_title = {}
    for track in tracks:
        for name in titles_of(track):
            by_title.setdefault(name, []).append(track)

    files = list_folder(folder)
    print(f"drive files: {len(files)} in folder {folder}", flush=True)

    out, used, problems = {}, {}, []
    for entry in files:
        track, how = identify(entry["name"], tracks, by_title)
        if not track:
            problems.append((entry["name"], how))
            continue
        # an exact artist+title hit is authoritative, so the same master may serve a
        # re-upload of the same song; weaker matches may not overwrite each other
        if track["id"] in used and how != "artist + title":
            problems.append((entry["name"], f"duplicate of {used[track['id']]} for {track['slug']}"))
            continue
        used[track["id"]] = entry["name"]
        out[track["id"]] = {
            "fileId": entry["fileId"],
            "name": entry["name"],
            "url": DOWNLOAD.format(entry["fileId"]),
            "matchedBy": how,
        }

    os.makedirs(RAW, exist_ok=True)
    with open(os.path.join(RAW, "drive_audio.json"), "w", encoding="utf-8") as handle:
        json.dump(out, handle, ensure_ascii=False, indent=1)

    print(f"matched {len(out)} tracks", flush=True)
    for name, why in problems:
        print(f"  skipped: {name[:70]} -> {why}", flush=True)

    missing = [track["slug"] for track in tracks if track["id"] not in out]
    print(f"tracks with no master: {len(missing)}", flush=True)
    for slug in missing[:20]:
        print(f"  - {slug}", flush=True)


if __name__ == "__main__":
    main()
