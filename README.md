# JMS Records — website

A label site for **JMS Records**, built around the actual YouTube catalogue
([@JMSRecordsOfficial](https://www.youtube.com/@JMSRecordsOfficial)):
353 releases, 142 artists and 104 genres, with real cover art, real streaming links
and a player that keeps playing while you browse.

## Stack

- **React 18 + TypeScript + Vite** (no UI framework — hand-written CSS in `src/styles.css`)
- **React Router** for the routes
- **YouTube IFrame API** for playback (see _Playback_ below)
- A small **Python** scrape/build pipeline that turns the channel into `src/data/jms.json`

## Pages

| Route | What it does |
| --- | --- |
| `/` | NCS-style hero with starfield + orbiting rings, hero search, latest releases, genres, artists, creator CTA |
| `/music` | Full tracklist: search, genre chips, sort, load-more, BPM / key columns where the wiki documents them |
| `/track/:slug` | Art, title, artists, play button, streaming + download buttons, BPM / key, credit-line copy, release notes, related tracks |
| `/artists` · `/artists/:slug` | Roster grid (YouTube profile pictures) and per-artist discography with a link to the artist's channel |
| `/collabs` | Label collabs — partner labels that co-release with JMS, each with its own release list |
| `/search?q=` | Full-catalogue search with fuzzy matching (`ba.r` matches "Break Free") |
| `/licensing` | Use rules, copy-paste credit template, partner-release notes |
| `/about` | Label story and catalogue stats |
| `/team` | The people running the label — owner, president and A&R, with artist profile links |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc --noEmit && vite build  → dist/
npm run preview
```

## Data pipeline

`src/data/jms.json` is generated. To refresh it from the channel:

```bash
python scripts/scrape_details.py      # channel catalogue + descriptions + upload dates
python scripts/scrape_links.py        # resolves smart links → Spotify, Apple Music, …
python scripts/match_apple.py         # iTunes catalogue → Apple pages for uploads that list none
python scripts/scrape_avatars.py      # artist channels tagged in descriptions → profile pictures
python scripts/scrape_wiki.py         # BPM + key from the JMS Records Fandom wiki
python scripts/scrape_label_avatars.py # partner labels → public/images/labels/
python scripts/build_data.py          # merges everything → src/data/jms.json
```

Helper scripts (run on demand):

```bash
python scripts/export_audio_checklist.py   # data/audio-checklist.csv — which releases still need a file
python scripts/import_audio.py <folder>    # match a folder of owned audio into public/audio/
python scripts/match_drive_audio.py        # link the compiled Drive master folder
```

Raw scrape inputs are cached in `.tmp/` while the scripts run and are then copied to `data/raw/`,
so `python scripts/build_data.py` also works offline from that snapshot. The generated dataset is
written to `src/data/jms.json` plus a readable copy in `data/raw/tracks.raw.json`.

Store links come from the smart link in each upload's description. Known hosts are `ffm.to`,
`too.fm`, `toolost.fm` / `toolost.com`, `linkfire.com`, `lnk.to` and `hyperfollow.com`, and a URL
pasted right after "Listen on all platforms:" is also followed so a new provider still gets
attempted. Direct `open.spotify.com` and `music.apple.com/…/album/…` links pasted in the text are
read as well, so an upload that skips the smart link still gets its stores. Pre-save links resolve
to an OAuth handshake instead of stores, so those are skipped and reported as
`note: pre-save smart link, release not on stores yet` until the release goes live.

A release is often distributed *after* its upload, which leaves the smart link listing fewer stores
than really exist. `scripts/match_apple.py` covers that gap: for uploads with no Apple link it asks
the public iTunes catalogue, and only accepts a hit when the track name matches exactly (including
any "(X Remix)" suffix) **and** a credited artist appears in the store's artist field, so it cannot
attach the wrong release. Results and "checked, nothing found" markers are cached in
`data/raw/apple_matches.json`, so re-runs only look at new uploads; `--refresh` re-searches
everything. Spotify cannot be discovered this way (its API needs OAuth), so a Spotify URL that
appears after upload still has to be pinned by hand.

When a smart link has been deleted at the source it returns 404 and nothing can be resolved, so
`build_data.py` prints a `warning: smart link resolved to no store` line for those uploads. Pin the
stores you have verified by hand in `LINK_OVERRIDES` (top of `scripts/build_data.py`), keyed by
video id:

```python
LINK_OVERRIDES = {
    "DrMaSZ1dzJI": {
        "spotify": "https://open.spotify.com/track/5dWmNik8H1pKYdw2HKU4R0",
        "appleMusic": "https://music.apple.com/us/album/epsilon/6828274727",
    },
}
```

Cover art is resolved separately from those links, so a dead smart link also leaves a track on
its YouTube thumbnail. Pin the square art in `COVER_OVERRIDES` (same file, keyed by video id) as
`(url, source)`, where source is what `track.coverSource` reports:

```python
COVER_OVERRIDES = {
    "DrMaSZ1dzJI": ("https://is1-ssl.mzstatic.com/.../1000x1000bb.jpg", "apple"),
}
```

The title comes from the YouTube upload, so a typo there also reaches the page, the slug and the
credit line. `TITLE_OVERRIDES` (same file, keyed by video id) pins the release name the stores
carry instead; the credit text is rewritten to match:

```python
TITLE_OVERRIDES = {
    "3C_G2S8mOW8": "Letting Go",  # uploaded as "Letting You Go"
}
```

`TITLE_ALIASES` (same file) lists other spellings to keep working — search, and the Drive matcher,
check them too, so a master still named after the old title keeps its Download button:

```python
TITLE_ALIASES = {
    "3C_G2S8mOW8": ["Letting You Go"],
}
```

`RELEASE_OVERRIDES` fixes a misspelled release tag the same way; because albums are grouped by
that tag, the corrected spelling also files the release into the right collection:

```python
RELEASE_OVERRIDES = {
    "O9-XHEZQfj4": "JMS EP Release (Godfather EP)",  # tagged "Gothfather EP"
}
```

An upload whose title is not the usual `Artist - Title | Genre | Release` shape (it would be
skipped for having no `" - "`) gets its credit and genre from `UPLOAD_OVERRIDES`; any part left
out keeps whatever the title parser found:

```python
UPLOAD_OVERRIDES = {
    "RhX65XEZ644": {"artist": "AIM", "genre": "MIX"},  # JMS Best of 2026 Mix
}
```

`IGNORE_SMART_LINKS` drops the stores and store art of an upload whose description reuses another
release's smart link (it would otherwise resolve to that release's Spotify and Apple pages), and
`SKIP_UPLOADS` keeps a video that is not a release (a teaser, say) out of the catalogue:

```python
IGNORE_SMART_LINKS = {"V-CL6pxxmwI": "reuses the GeoNomia - December smart link"}
SKIP_UPLOADS = {"fysUTLql13s": "teaser for TAKEDOWN, not the release"}
```

`GENRE_ALIASES` folds a misspelled genre into the existing category (`"Full Flavor"` →
`"Full Flavour"`), and release tags are compared with punctuation flattened, so `JMS vs TIRU.
Release (R3)` still joins the `JMS vs. TIRU` album.

### Publishing a new upload

Only the first step needs to touch the network for the whole catalogue:

```bash
python scripts/scrape_details.py   # re-walks /videos, fetches watch pages ONLY for new ids
python scripts/scrape_links.py     # re-resolves streaming links and cover art
python scripts/build_data.py       # rebuild — the new release becomes the home page hero
```

`scrape_details.py` reuses the previous `details.json` and only opens watch pages for uploads it has
not seen, so a single new song costs one request instead of 350 — pass `--full` to force a complete
re-scrape (worth doing occasionally, since descriptions and view counts drift). `--catalog-only`
just refreshes the listing.

How the data is derived:

- **Titles** — `Artist - Song | Genre | JMS Release` is split into artists, genre and release tag.
  The genre field can list several genres (`Neurofunk / Melodic Dubstep`, `Trap + Future Bass`,
  `Rapstep & UK Garage`): each becomes its own genre category, so the release shows up under all of
  them (`track.genres` / `track.genreSlugs`, the first one being the primary).
  `(X Remix)` / `(X VIP)` / `(ft. X)` / `(feat. X)` in the title or the artist label are credited too:
  remixers and featured artists get their own artist entry (flagged with `remixCount` /
  `featureCount`, and their releases land on their page) and appear as a linked "Remix by X" and
  "feat. X" on the release page. Shorthand names listed in `ARTIST_MERGES` share one artist page
  instead of being split in two.
- **Cover art** — Apple Music artwork (1000×1000) when the upload's smart link resolves to a store,
  otherwise the Spotify oEmbed thumbnail (640×640), otherwise the YouTube still. The track page
  falls back to `hqdefault` if a store image 404s.
- **Artist pictures** — each upload's `Follow <Artist>: @handle` block is matched to the credited
  artists, then that channel's avatar is downloaded to `public/images/artists/`. Serving them
  locally avoids YouTube's rate limiting (hotlinked avatars start getting blocked) and keeps the
  roster working offline. Artists with no tagged channel fall back to their latest release art.
  When one person is credited under two names, `ARTIST_MERGES` in `scripts/build_data.py` folds them
  into a single artist page (the shorthand is kept in `aliases` so track titles stay truthful).
- **Streaming links** — the label's own "Listen on all platforms" smart links are followed per store.
  When a release was never distributed, the track page points at that store's **search** instead of
  fabricating a link, and YouTube is always available.
- **Credit line** — parsed from the YouTube description so it matches what the label published.
- **Downloads** — three sources feed `track.download`, in priority order: an MP3 dropped into
  `public/audio/` named after the video id (`<videoId>.mp3`) or the slug, the label's compiled
  Drive master folder (`scripts/match_drive_audio.py`, which matched 357 of 358 releases), then a
  Google Drive link in the upload description. Local files force a save dialog; Drive links open the
  direct download in a new tab because browsers ignore `download` across origins. Releases without a
  master still render a dimmed control titled "No download available for …".
- **BPM & key** — read from the `BPM=` / `Key=` fields of each song's Infobox on the
  [JMS Records Fandom wiki](https://junometrixsounds-records.fandom.com/wiki/JMS_Records_Wiki), with
  the wiki's "Songs in <n> BPM" / "Songs in <key>" categories as a fallback. The wiki has only
  documented part of the catalogue, so this is a sparse lookup: roughly 66 of 353 releases carry a
  value today and everything else omits the fields rather than guessing. Wiki songs are paired to
  our uploads by YouTube id first (ignored when several pages reuse one placeholder link), then by
  normalized title plus artist. `data/raw/wiki_songs.json` caches the result so builds stay offline.
- **Label partners** — a co-release is detected from the release tag (`JMS x Nova Pulse Records
  Release`, `JMS x JFLR Collab`). `LABEL_PARTNERS` in `scripts/build_data.py` maps the wording used
  in the tag to a canonical name, slug and YouTube handle, so the same partner written two ways
  ("Outbreak Sound" / "Outbreak Electronic") lands on one page. Every tag is listed there — adding a
  new partner is a one-line entry, no scraper change. 13 releases across 6 partners today.
  `scripts/scrape_label_avatars.py` resolves each label's channel (searching by name when the
  description never tagged a handle) and downloads its profile picture to `public/images/labels/`.

### Getting downloadable audio

Audio is **never** ripped from YouTube — that breaks YouTube's terms and makes an unlicensed copy of
each master, and a converter site returns a re-encoded file worse than the original anyway. The
label's own copies are the source:

1. **Artists' masters** — ask for the WAV/320 MP3 (an A&R inbox already exists for this).
2. **YouTube Studio** — the channel can download its *own* uploads from Studio. That is YouTube's
   sanctioned download, not a rip.
3. **Distributor** — anything on Spotify/Apple has a master waiting in DistroKid or similar.
4. **SoundCloud** — where the artist enabled "Allow downloads", the original file is already there.

The catalogue is already covered: N30-Arctrux compiled every master into one Drive folder, and
`scripts/match_drive_audio.py` matches those files to releases:

```bash
python scripts/match_drive_audio.py                                   # default folder
python scripts/match_drive_audio.py https://drive.google.com/drive/folders/<id>
python scripts/build_data.py                                          # wire them up
```

It reads the folder's public listing (no API key, nothing downloaded), strips the
`<Artist> - <Title> ｜ <Genre> ｜ <Release>` suffix, and matches on artist + title exactly, using the
release tag to separate uploads of the same song. Anything it cannot place is printed instead of
guessed. The result is cached in `data/raw/drive_audio.json`, and a new upload only needs a re-run
once its master lands in the folder — 357 of 358 releases are covered today.

For files you would rather host yourself, `python scripts/export_audio_checklist.py` writes
`data/audio-checklist.csv` (one row per release with its YouTube link and expected filename), and
the importer copies owned audio into `public/audio/`:

```bash
python scripts/import_audio.py "C:/Users/me/Downloads/jms masters" --dry-run   # preview matches
python scripts/import_audio.py "C:/Users/me/Downloads/jms masters"            # copy into public/audio/
python scripts/import_audio.py masters --to-mp3                               # ffmpeg → 320k MP3
```

The importer recognises `<videoId>.mp3`, `<slug>.mp3`, `Artist - Title.mp3` and
`Artist - Title (Official Audio).mp3`, skips anything that already has a file, and lists anything it
cannot place with confidence rather than guessing. Local files win over the Drive folder.

The download control switches from the dimmed placeholder to a live link on the release page, in
the track list and in the player bar. `download` attributes only force a save dialog for these
local files; Drive links open in a new tab because browsers ignore `download` across origins.

## Playback

Tracks play through the official YouTube embed, so nothing is re-hosted. The player bar is global:
it survives navigation, has seek/volume/queue and a "Watch on YouTube" escape hatch.

> Some browsers cannot decode YouTube's streams inside an embed (for example, stripped-down
> Electron/VS Code preview browsers). In that case the player shows the reason plus a direct
> YouTube link instead of failing silently. Use Chrome, Edge, Firefox or Safari for playback.

## Deploying

`npm run build` emits a static SPA in `dist/`. Because the app uses real URLs, the host must
rewrite unknown paths to `index.html`:

- **Netlify** — `public/_redirects` is included (`/* /index.html 200`).
- **Vercel** — `vercel.json` is included with the same rewrite.
- **GitHub Pages** — copy `dist/index.html` to `dist/404.html` after building.

## Project layout

```
scripts/       scrape + build pipeline (Python, stdlib only), audio importer + checklist export
public/audio/  label-supplied MP3s (optional, overrides the Drive masters)
public/images/artists/  downloaded artist profile pictures
public/images/labels/   downloaded partner label logos
src/components Header, Footer, PlayerBar, TrackRow/Card, PlatformLinks, DownloadLink, Starfield, Icons
src/pages/     Home, Music, Track, Artists, Artist, Collabs, Search, Licensing, About, Team, NotFound
src/player/    PlayerProvider — YouTube IFrame API wrapper + global player state
src/lib/       dataset access, formatting, search scoring, document title
src/data/      jms.json (generated)
data/raw/      scrape snapshots (catalogue, links, avatars, wiki BPM/key, Apple matches)
```
