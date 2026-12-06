"""Match a folder of audio files to the catalogue and install them for download.

Audio is never pulled from YouTube. Point this at the files the label already owns
- masters from the artists, downloads from YouTube Studio for the channel's own
uploads, or store files from the distributor - and it copies each one into
public/audio/ under the name build_data.py looks for.

    python scripts/import_audio.py "C:/Users/me/Downloads/jms masters"
    python scripts/import_audio.py masters --dry-run
    python scripts/import_audio.py masters --to-mp3

Anything it cannot place confidently is listed instead of guessed, so a wrong file
never ends up on the wrong song. Run scripts/build_data.py afterwards.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "src", "data", "jms.json")
AUDIO_DIR = os.path.join(BASE, "public", "audio")
AUDIO_EXTENSIONS = (".mp3", ".wav", ".m4a", ".flac", ".aac", ".ogg", ".opus")
LOSSLESS = (".wav", ".flac", ".m4a", ".aac", ".ogg", ".opus")
NOISE = re.compile(
    r"\b(official|audio|lyrics?|video|visuali[sz]er|hd|hq|4k|explicit|clean|"
    r"premiere|out now|free download|jms|records?|release)\b",
    re.I,
)


def normalize(text):
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def loose(text):
    """Normalized form with the usual YouTube/promo words removed."""
    return NOISE.sub(" ", normalize(text)).strip()


def load_tracks():
    with open(DATA, encoding="utf-8") as handle:
        return json.load(handle)["tracks"]


def audio_files(folder):
    for root, _dirs, names in os.walk(folder):
        for name in sorted(names):
            if os.path.splitext(name)[1].lower() in AUDIO_EXTENSIONS:
                yield os.path.join(root, name)


def identify(path, tracks, by_id):
    """Return (track, how) or (None, reason)."""
    stem = os.path.splitext(os.path.basename(path))[0]
    compact = re.sub(r"[^A-Za-z0-9_-]", "", stem)

    for candidate in re.findall(r"[A-Za-z0-9_-]{11}", stem):
        if candidate in by_id:
            return by_id[candidate], "video id"

    flat = normalize(stem).replace(" ", "")
    for track in tracks:
        if flat == track["slug"].replace("-", ""):
            return track, "slug"

    haystack = loose(stem)
    wanted = [t for t in tracks if loose(t["title"]) and loose(t["title"]) in haystack]
    if len(wanted) == 1:
        return wanted[0], "title"
    if len(wanted) > 1:
        artist = [t for t in wanted if loose(t["artistLabel"]) and loose(t["artistLabel"]) in haystack]
        if len(artist) == 1:
            return artist[0], "artist + title"
        return None, f"ambiguous: {', '.join(t['slug'] for t in wanted[:4])}"

    by_artist = [
        t
        for t in tracks
        if loose(t["artistLabel"])
        and loose(t["artistLabel"]) in haystack
        and normalize(t["title"]).replace(" ", "") in compact.lower()
    ]
    if len(by_artist) == 1:
        return by_artist[0], "artist + fuzzy title"
    return None, "no confident match"


def to_mp3(source, target):
    try:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", source, "-b:a", "320k", target],
            check=True,
            capture_output=True,
        )
        return True
    except (OSError, subprocess.CalledProcessError):
        return False


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", help="folder of audio files to import (searched recursively)")
    parser.add_argument("--dry-run", action="store_true", help="report matches without copying anything")
    parser.add_argument(
        "--to-mp3",
        action="store_true",
        help="convert lossless sources to 320k MP3 with ffmpeg (keeps the label wording honest)",
    )
    args = parser.parse_args()

    sys.stdout.reconfigure(encoding="utf-8")
    if not os.path.isdir(args.folder):
        raise SystemExit(f"not a folder: {args.folder}")

    tracks = load_tracks()
    by_id = {t["id"]: t for t in tracks}
    os.makedirs(AUDIO_DIR, exist_ok=True)

    imported, skipped, failed = [], [], []
    for path in audio_files(args.folder):
        track, how = identify(path, tracks, by_id)
        if not track:
            failed.append((os.path.basename(path), how))
            continue

        ext = os.path.splitext(path)[1].lower()
        if track.get("download") and track["download"]["source"] == "drive":
            skipped.append((os.path.basename(path), f"{track['slug']} already links a Drive file"))
            continue
        existing = [
            name for name in os.listdir(AUDIO_DIR) if os.path.splitext(name)[0] == track["id"]
        ]
        if existing:
            skipped.append((os.path.basename(path), f"{track['slug']} already has {existing[0]}"))
            continue

        target_ext = ".mp3" if args.to_mp3 and ext in LOSSLESS else ext
        target = os.path.join(AUDIO_DIR, f"{track['id']}{target_ext}")
        if args.dry_run:
            imported.append((os.path.basename(path), f"{track['slug']} ({how})", os.path.basename(target)))
            continue

        if target_ext != ext:
            if not to_mp3(path, target):
                skipped.append((os.path.basename(path), "ffmpeg missing or failed - install ffmpeg or drop --to-mp3"))
                continue
        else:
            shutil.copy2(path, target)
        imported.append((os.path.basename(path), f"{track['slug']} ({how})", os.path.basename(target)))

    print(f"{'would import' if args.dry_run else 'imported'}: {len(imported)}")
    for source, match, target in imported:
        print(f"  + {source}  ->  {match}  =>  {target}")
    if skipped:
        print(f"\nskipped {len(skipped)}")
        for source, reason in skipped:
            print(f"  - {source}: {reason}")
    if failed:
        print(f"\nneeds a human {len(failed)}")
        for source, reason in failed:
            print(f"  ! {source}: {reason}")
        print("  rename to <videoId>.mp3 or <slug>.mp3 and re-run")

    with_file = {os.path.splitext(n)[0] for n in os.listdir(AUDIO_DIR)}
    missing = [t for t in tracks if t["id"] not in with_file and t["download"] is None]
    print(f"\ndownloadable now: {len(tracks) - len(missing)} / {len(tracks)}")
    if imported and not args.dry_run:
        print("next: python scripts/build_data.py")


if __name__ == "__main__":
    main()
