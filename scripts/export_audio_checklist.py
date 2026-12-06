"""Write a per-release checklist for collecting downloadable audio.

Produces data/audio-checklist.csv: one row per release with the YouTube link, the
filename build_data.py expects, and what is already available, so the label can
work through the catalogue in a spreadsheet and tick releases off.

    python scripts/export_audio_checklist.py
"""

import csv
import json
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "src", "data", "jms.json")
AUDIO_DIR = os.path.join(BASE, "public", "audio")
OUT = os.path.join(BASE, "data", "audio-checklist.csv")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    with open(DATA, encoding="utf-8") as handle:
        tracks = json.load(handle)["tracks"]

    installed = {os.path.splitext(n)[0] for n in os.listdir(AUDIO_DIR)} if os.path.isdir(AUDIO_DIR) else set()

    rows = []
    for track in tracks:
        download = track.get("download")
        if track["id"] in installed:
            status = "ready (local file)"
            source = "public/audio"
        elif download and download["source"] == "drive":
            status = "ready (Drive link)"
            source = download["url"]
        elif download:
            status = "ready (link)"
            source = download["url"]
        else:
            status = "needs file"
            source = ""

        rows.append(
            {
                "status": status,
                "artist": track["artistLabel"],
                "title": track["title"],
                "genre": track["genre"],
                "released": track["published"],
                "youtube": track["links"]["youtube"],
                "save_as": f"{track['id']}.mp3",
                "slug": track["slug"],
                "source": source,
            }
        )

    rows.sort(key=lambda r: (r["status"] != "needs file", r["artist"].lower(), r["title"].lower()))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    ready = sum(1 for r in rows if r["status"] != "needs file")
    print(f"wrote {OUT}")
    print(f"ready {ready} / {len(rows)} | needs file {len(rows) - ready}")


if __name__ == "__main__":
    main()
