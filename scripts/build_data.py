"""
Build the site dataset from the scraped snapshots.

Inputs : .tmp/yt_all.json, .tmp/details.json, .tmp/links.json
Outputs: data/raw/tracks.raw.json (debug copy) and src/data/jms.json (consumed by the app)

Run:  python scripts/build_data.py
"""
import json, re, datetime, os, unicodedata

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = os.path.join(BASE, ".tmp")
RAW = os.path.join(BASE, "data", "raw")
AUDIO_DIR = os.path.join(BASE, "public", "audio")
AUDIO_EXTENSIONS = (".mp3", ".wav", ".m4a", ".flac")

CHANNEL = {
    "name": "JMS Records",
    "handle": "@JMSRecordsOfficial",
    "url": "https://www.youtube.com/@JMSRecordsOfficial",
    "tagline": "We Upload. You Get Heard.",
    "description": (
        "JMS Records provides copyright free music for the world to listen to. With a list of over 150 "
        "artists and 350 releases, JMS aims to give artists their next chance. Browse every release, "
        "listen instantly, and find the streaming links for Spotify, Apple Music and YouTube."
    ),
    "logo": "/logo.png",
    "demoForm": "https://docs.google.com/forms/d/e/1FAIpQLSdF6WB_K8UVrMpIdgDJh4QFgi618AQKXsTn5LI3jbNWWDRHeA/viewform",
    "discord": "https://discord.gg/CRktJVSUdG",
    "wiki": "https://junometrixsounds-records.fandom.com/wiki/JMS_Records_Wiki",
    "upcoming": "https://docs.google.com/presentation/d/17RiIspzu58zOl5WGVLoGRqBsTbnvLx2REf_2Yvdjf8U/edit",
}

RELEASE_SPLIT = " | "
# hosts JMS pastes smart links on: feature.fm (ffm.to), its Too Lost aliases (too.fm,
# toolost.fm / toolost.com) and linkfire-family shorteners
SMART_LINK = re.compile(
    r"https?://(?:[a-z0-9-]+\.)*(?:ffm\.to|too\.fm|toolost\.fm|toolost\.com|linkfire\.com|lnk\.to|hyperfollow\.com)"
    r"/[^\s\"'<>)]+",
    re.I,
)
# a pre-save link resolves to an OAuth handshake, which is not a playable store page
AUTH_URL = re.compile(
    r"(?:accounts\.spotify\.com|accounts\.google\.com|/authorize|/oauth|login\.tidal\.com|"
    r"connect\.deezer\.com|amazon\.com/ap/oa|secure\.soundcloud\.com|anghami\.com/login|boomplay\.com/oauth)",
    re.I,
)

# smart links are sometimes deleted at the source, so there is nothing to resolve and every
# store stays empty. pin verified store URLs here instead of re-scraping.
# key = video id, value = platform -> url (platforms match the "links" payload).
LINK_OVERRIDES = {
    # Ansu Kamara – Epsilon: description's ffm.to returns 404; stores verified by hand
    "DrMaSZ1dzJI": {
        "spotify": "https://open.spotify.com/track/5dWmNik8H1pKYdw2HKU4R0",
        "appleMusic": "https://music.apple.com/us/album/epsilon/6828274727",
    },
    # YTM – Don't Deserve To Be Loved: upload has no smart link; stores verified by hand
    "7xuQfsmWVSk": {
        "spotify": "https://open.spotify.com/album/0FcTO5aHzPLvSjpKB5yPLE",
        "appleMusic": "https://music.apple.com/us/album/dont-deserve-to-be-loved/6843379564?i=6843379570",
    },
    # YTM – Sunrise: the smart link resolves to the album page; the label prefers the track URL
    "6RrBcGj2exQ": {
        "spotify": "https://open.spotify.com/track/6aOqQewAO6rSEGxTdDFcqv",
    },
    # Purllow – All Or Nothing: distributed after the smart link was created, so it still
    # lists only Tidal + Deezer. Stores verified through oEmbed and the iTunes catalogue.
    "-dWd1wyn72U": {
        "spotify": "https://open.spotify.com/album/1lSZN1pw8QlbknS39ltCNn",
        "appleMusic": "https://music.apple.com/us/album/all-or-nothing/6828136021",
    },
    # Juicy The 11th Dragon – Comet: the smart link dropped its Spotify entry when the Apple
    # listing appeared. The album is still live on Spotify, verified through oEmbed.
    "heve19XJmjM": {
        "spotify": "https://open.spotify.com/album/0T8A7vJSvp0G8NcjPDZwnV",
    },
    # Kosmos – Letting Go: iTunes returned a same-titled single by another Kosmos (a
    # "Records DK" release with seaside art). The JMS release is the "Letting Go - Single"
    # (catalogue 6831710574, track 6831710575, ℗ JMS Records).
    "3C_G2S8mOW8": {
        "appleMusic": "https://music.apple.com/us/album/letting-go/6831710574?i=6831710575",
    },
    # Manomatic & Dark7ex – Endless Skies: the smart link no longer lists Spotify, the album
    # page is still live (checked through oEmbed). It is the JMS vs. TIRU artwork.
    "krupJM855WE": {
        "spotify": "https://open.spotify.com/album/0801mHZsr6V7qQJ2Jye6Ah",
    },
    # GeoNomia – December: the smart link dropped Amazon; the album page still resolves.
    "poGWSsndtC0": {
        "amazonMusic": "https://music.amazon.com/albums/B0HWM5GKVW",
    },
    # toxii_XD & colordoggo – my time: the smart link picked up its Apple listing and dropped
    # Amazon in the same edit. The Amazon album is still live.
    "t9bytF_sJEk": {
        "amazonMusic": "https://music.amazon.com/albums/B0HWJCSLSV",
    },
}

# square release art pinned by hand, for uploads whose smart link is dead so no store
# artwork could be read, or when the label supplies its own. key = video id,
# value = (url, source used by track.coverSource; 'custom' = a file in public/images/covers)
COVER_OVERRIDES = {
    # Ansu Kamara – Epsilon: Apple catalogue art, larger than the YouTube thumbnail
    "DrMaSZ1dzJI": (
        "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bd/2d/fc/bd2dfc01-deab-ad23-5ac6-f9a897e4e7e7/8447845460293.jpg/1000x1000bb.jpg",
        "apple",
    ),
    # YTM – Don't Deserve To Be Loved: upload has no smart link, so no store art to read
    "7xuQfsmWVSk": (
        "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/9f/47/45/9f474581-b0b0-940b-89bf-4742e2ba71c9/1772591.jpg/1000x1000bb.jpg",
        "apple",
    ),
    # Purllow – All Or Nothing: the smart link has no Apple entry, so no square art was found
    "-dWd1wyn72U": (
        "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/5c/17/af/5c17af77-4bf5-874b-d488-e0abdfc350fe/8447845457811.jpg/1000x1000bb.jpg",
        "apple",
    ),
    # YTM – Sunrise: the label swapped in its own artwork, stored in public/images/covers/
    "6RrBcGj2exQ": ("/images/covers/ytm-sunrise.jpg", "custom"),
    # Kosmos – Letting Go: the failed iTunes match had pinned another artist's seaside photo
    "3C_G2S8mOW8": (
        "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/28/56/98/285698d8-892a-2d82-05e9-821935ed6222/8447845515306.jpg/1000x1000bb.jpg",
        "apple",
    ),
    # Manomatic & Dark7ex – Endless Skies: Spotify replaced the JMS vs. TIRU artwork with the
    # release's own cover; the smart link no longer lists Spotify, so read it from oEmbed
    "krupJM855WE": (
        "https://image-cdn-fa.spotifycdn.com/image/ab67616d0000b273af03dfb112bbf2a23f215063",
        "spotify",
    ),
}

# uploads whose YouTube title misspells the release name the stores carry. the store title
# is what the artist and the credit line need, so it wins here. key = video id.
TITLE_OVERRIDES = {
    # Kosmos – Letting Go: uploaded as "Letting You Go"; Spotify, Apple, Deezer and Amazon
    # all list it as "Letting Go" (Deezer: label JMS Records, 2026-11-01)
    "3C_G2S8mOW8": "Letting Go",
}

# other wordings of a release title that should still find the track: the label's Drive master
# for Kosmos is still named after the original upload, and old links spell it that way too.
TITLE_ALIASES = {
    "3C_G2S8mOW8": ["Letting You Go"],
}

# uploads whose release tag is misspelled, keyed by video id. The corrected tag also puts the
# release in the right album collection, because albums match on the tag.
RELEASE_OVERRIDES = {
    # OnCloud9, Sairo & Juicy The 11th Dragon – Robbery: tagged "Gothfather EP"
    "O9-XHEZQfj4": "JMS EP Release (Godfather EP)",
}

# uploads whose title is not the usual "Artist - Title | Genre | Release" shape, so the
# credit, genre and release have to be spelled out here. key = video id, value = the parts
# to replace (any part left out keeps whatever parse_title found).
UPLOAD_OVERRIDES = {
    # JMS Best of 2026 Mix: titled "JMS Best of 2026 Mix | JMS Release" with no artist. The
    # label credits the compiler AIM, and the upload's genre is simply "MIX".
    "RhX65XEZ644": {"artist": "AIM", "genre": "MIX"},
}

# uploads that are on the channel but are not releases, keyed by video id -> why. Anything
# without " - " in its title is already skipped (channel announcements, compilations).
SKIP_UPLOADS = {
    # a 19-second teaser; the song itself is duDJsrUCNRk ("TAKEDOWN", JMS Release)
    "fysUTLql13s": "teaser for TAKEDOWN, not the release",
}

# uploads whose description reuses another release's smart link, so it resolves to the wrong
# record's stores and artwork. key = video id -> why; the stores and store art are dropped and
# the page falls back to store search.
IGNORE_SMART_LINKS = {
    # Sairo – Dreamestate: the description carries too.fm/x5wr3m5, which is the link for
    # GeoNomia - December (it resolves to that release's Spotify and Apple pages)
    "V-CL6pxxmwI": "reuses the GeoNomia - December smart link",
}

# spellings the label uses for a genre that already exists, so one genre does not split in two.
GENRE_ALIASES = {
    "full flavor": "Full Flavour",
}

# the catalogue sometimes shortens an artist name in the title; these are the same artist,
# so they share one page. key = slug of the shorthand, value = the full credit.
ARTIST_MERGES = {
    "jt11d": "Juicy The 11th Dragon",
    "rg5": "RedGalaxy5",
    # the same artist uploads under both spellings, so they share one page
    "dj-durd-e": "durd!e",
    # DJ_durd1e is the same artist again, with a digit 1 this time
    "dj-durd1e": "durd!e",
    # three leetspeak spellings the label used for one artist; the oldest upload names them
    # "CH1ILION", so that is the one on the page
    "ch1il1ion": "CH1ILION",
    "chi1l1on": "CH1ILION",
}

# channel picture (and handle) the label supplies directly, for artists the avatar scraper
# cannot resolve on its own. key = artist slug, value = local file + channel handle.
ARTIST_AVATAR_OVERRIDES = {
    "durd-e": {"avatar": "/images/artists/durd-e.jpg", "handle": "@durd1eツ"},
    # the picture tagged on DOUBLE SM releases is Evelyn's own channel, so give it to her
    "evelyn": {"avatar": "/images/artists/evelyn.jpg", "handle": "@EvelynOfficialPage"},
}

# labels JMS has co-released with. key = the wording used in the release tag, so the same
# partner written two ways ("Outbreak Sound" / "Outbreak Electronic") lands on one page.
LABEL_PARTNERS = {
    "nova pulse records": {"slug": "nova-pulse-records", "name": "Nova Pulse Records", "handle": "@novapulserecords"},
    "outbreak sound": {"slug": "outbreak-sound", "name": "Outbreak Sound", "handle": "@TheOutbreakSound"},
    "outbreak electronic": {"slug": "outbreak-sound", "name": "Outbreak Sound", "handle": "@TheOutbreakSound"},
    "noverse records": {"slug": "noverse-records", "name": "Noverse Records", "handle": None},
    "cosmic kitty records": {"slug": "cosmic-kitty-records", "name": "Cosmic Kitty Records", "handle": None},
    "jflr": {"slug": "jflr-records", "name": "JFLR Records", "handle": "@JFLRRecordsOfficialChannel"},
    "eridanus": {"slug": "eridanus-records", "name": "Eridanus Records", "handle": "@EridanusRecords"},
    "eridanus records": {"slug": "eridanus-records", "name": "Eridanus Records", "handle": "@EridanusRecords"},
}

COLLAB = re.compile(r"\bx\s+([^|]+?)\s*(?:release|collab)\b", re.I)

# JMS vs. TIRU runs in numbered rounds and every upload's description names its round,
# e.g. "JMS vs. TIRU Round 1: Emotional", so a new round groups itself on the album page.
ROUND = re.compile(r"JMS\s+vs\.?\s*TIRU\s+round\s+(\d+)\s*[:\-\u2013\u2014]\s*([^\n\r]+)", re.I)

# Albums and label series shown on /albums. A track belongs to an album when its release tag
# contains one of the entry's "tags" (case-insensitive), so a new JMS vs. TIRU upload joins
# that album automatically without touching this file.
#   key       = album slug (stable URL)
#   tags      = substrings matched against the release tag
#   playlist  = optional YouTube playlist the album was published as
#   art       = optional cover, falls back to the newest release's artwork
#   coverFrom = slug of the member whose artwork the album reuses (default: the newest one)
ALBUMS = {
    "jms-vs-tiru": {
        "title": "JMS vs. TIRU",
        "blurb": (
            "A head-to-head series with TIRU: three rounds, each pairing JMS artists against TIRU's roster "
            "while the crowd decides."
        ),
        "tags": ["jms vs. tiru"],
        "playlist": "https://www.youtube.com/playlist?list=PLFIYNfEQHqK4",
        "featured": True,
        # the event's own art, stored in public/images/covers/: Spotify has since swapped
        # Endless Skies' art for the release's own cover, and the event keeps its own
        "art": "/images/covers/jms-vs-tiru.jpg",
    },
    "adventure": {
        "title": "JMS Adventure",
        "blurb": "The long-running JMS Adventure series.",
        "tags": ["jms adventure"],
    },
    "evolution": {
        "title": "JMS Evolution",
        "blurb": "JMS: Evolution — the label's own compilation series.",
        "tags": ["jms: evolution", "jms:evolution"],
    },
    "by-the-seaside": {
        "title": "By The Seaside Remixes",
        "blurb": "Six official remixes of Speed Dragon's By The Seaside.",
        "tags": ["by the seaside"],
    },
    "godfather-ep": {
        "title": "The Godfather EP",
        "blurb": "The Godfather EP.",
        "tags": ["godfather ep"],
    },
    "jms01": {
        "title": "JMS01",
        "blurb": "The JMS01 collection.",
        "tags": ["jms01"],
    },
    "remixes": {
        "title": "Prague Remixes",
        "blurb": "Three official remixes of Sairo's Prague.",
        "tags": ["jms remix release"],
    },
}


def album_order(albums):
    """Featured collections first, then the most recent, then the biggest."""
    recent = sorted(albums, key=lambda a: (a["last"], a["count"]), reverse=True)
    return sorted(recent, key=lambda a: 0 if a["featured"] else 1)


def slug(text):
    text = text.translate(
        str.maketrans(
            {"ø": "o", "Ø": "O", "æ": "ae", "Æ": "AE", "ß": "ss", "ð": "d", "þ": "th", "ł": "l", "đ": "d", "ı": "i"}
        )
    )
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[’'`]", "", text.lower())
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def match_key(text):
    """Lowercase with every run of punctuation reduced to one space, so release tags and
    album tags compare regardless of how they were typed ("JMS vs TIRU." == "JMS vs. TIRU")."""
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


VIEW_RE = re.compile(r"^[\d.,]+\s*[KMB]?\s*(?:views?)?$", re.I)
AGE_RE = re.compile(r"ago|streamed", re.I)


def parse_catalog_row(rows):
    """Catalog rows mix view counts with the release age and, for collabs, partner channels."""
    views_text = next((r for r in rows if VIEW_RE.match(r or "")), "")
    age_text = next((r for r in rows if AGE_RE.search(r or "")), "")
    return parse_views(views_text), age_text


def parse_views(text):
    text = (text or "").replace("views", "").replace("view", "").strip()
    mult = 1
    if text.endswith("K"):
        mult, text = 1_000, text[:-1]
    elif text.endswith("M"):
        mult, text = 1_000_000, text[:-1]
    try:
        return int(float(text) * mult)
    except ValueError:
        return 0


def parse_length(text):
    parts = [p for p in (text or "").split(":") if p != ""]
    if not parts or not all(p.isdigit() for p in parts):
        return 0
    seconds = 0
    for part in parts:
        seconds = seconds * 60 + int(part)
    return seconds


FEAT_INLINE = re.compile(r"[(\[]\s*(?:feat|ft|featuring)\.?\s*([^)\]]+)[)\]]", re.I)


def split_artists(label):
    feats = []

    def take_feature(match):
        feats.append(match.group(1))
        return " "

    label = FEAT_INLINE.sub(take_feature, label)
    parts = re.split(r"(?i)\s+feat\.?\s+", label, maxsplit=1)
    primary = parts[0]
    if len(parts) > 1:
        feats.append(parts[1])
    pieces = re.split(r"\s*(?:,|&|\band\b)\s*|\s+[xX]\s+", primary)
    names = [p.strip() for p in pieces if p.strip()]
    featured = []
    for chunk in feats:
        featured += [p.strip() for p in re.split(r"\s*(?:,|&|\band\b)\s*", chunk) if p.strip()]
    return names, featured


REMIX_PATTERN = re.compile(
    r"[\(\[]\s*([^()\[\]]+?)\s*(remix|flip|bootleg|remake|edit|vip|rework|mashup)\s*[\)\]]", re.I
)
DASH_REMIX = re.compile(r"\s[-–]\s*([^-–(]{1,40}?)\s*(remix|flip|bootleg|edit)\s*$", re.I)


def split_credit_names(value):
    return [p.strip() for p in re.split(r"\s*(?:,|&|\band\b|\bx\b)\s*", value) if p.strip()]


def parse_remix(title):
    """'Song (Artist Remix)' -> (['Artist'], 'Remix'). The remixer is a credited artist too."""
    match = REMIX_PATTERN.search(title)
    if match:
        names, kind = match.group(1), match.group(2)
    else:
        match = DASH_REMIX.search(title)
        if not match:
            return [], None
        names, kind = match.group(1), match.group(2)
    names = re.sub(r"(?i)\b(feat\.?|ft\.?)\b.*$", "", names).strip()
    return split_credit_names(names), kind.capitalize()


def parse_title_features(title):
    names = []
    for match in FEAT_INLINE.finditer(title):
        names += split_credit_names(match.group(1))
    return names


# uploads sometimes list several genres in one field ("Neurofunk / Melodic Dubstep",
# "Trap + Future Bass", "Rapstep & UK Garage"). each one becomes its own category, so the
# release shows up under every genre it belongs to.
GENRE_SPLIT = re.compile(r"\s*(?:/|\+|&|,|\band\b)\s*", re.I)
# genre names that contain a separator themselves and have to stay in one piece
GENRE_COMPOUNDS = re.compile(r"drum\s*(?:and|&)\s*bass", re.I)


def split_genres(raw):
    """'Melodic Dubstep / Tearout' -> ['Melodic Dubstep', 'Tearout']."""
    text = re.sub(r"[\[\]]", " ", raw or "")
    text = GENRE_COMPOUNDS.sub("Drum and Bass", text)
    text = text.replace("Drum and Bass", "\x00")  # keep the compound out of the split
    names, seen = [], set()
    for piece in GENRE_SPLIT.split(text):
        name = re.sub(r"\s+", " ", piece).strip(" .")
        name = name.replace("\x00", "Drum and Bass")
        name = GENRE_ALIASES.get(name.lower(), name)
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        names.append(name)
    return names


def parse_title(raw):
    """'Artist - Title | Genre | JMS Release' -> parts"""
    # a few uploads write the pipe without spaces ("Title| Genre| [JMS Release]"), which
    # would otherwise leave the genre glued to the title
    chunks = []
    for piece in raw.split(RELEASE_SPLIT):
        chunks.extend(part.strip() for part in piece.split("|"))
    chunks = [chunk for chunk in chunks if chunk]
    head = chunks[0]
    genre = chunks[1] if len(chunks) > 1 else ""
    release = chunks[2] if len(chunks) > 2 else (chunks[1] if len(chunks) == 2 and "release" in chunks[1].lower() else "")
    if len(chunks) == 2 and release:
        genre = ""  # "Artist - Title | JMS Release" carries no genre, only the release tag

    if head.count(" - ") >= 1:
        artist, title = head.split(" - ", 1)
    else:
        artist, title = "", head

    # release tag written in the title instead of the metadata, e.g. "Song [J Release]"
    bracket = re.search(r"\[([^\]]+)\]", title)
    if bracket and not release:
        release = bracket.group(1)
    title = re.sub(r"\s*\[([^\]]+)\]\s*", " ", title).strip()
    # a tag whose closing bracket ended up in the next field still belongs to the release
    stray = re.search(r"\s*\[([^\[\]]+)$", title)
    if stray:
        if not release:
            release = stray.group(1)
        title = title[: stray.start()].strip()
    title = re.sub(r"\s{2,}", " ", title).strip()
    return artist.strip(), title, genre.strip(), release.strip()


def clean_release(tag):
    if not tag:
        return "JMS Release", False
    tag = tag.replace("[", "").replace("]", "").strip()
    is_ep = "ep" in tag.lower()
    return tag, is_ep


def parse_partners(release):
    """'JMS x Nova Pulse Records Release' -> the partner labels credited on that release."""
    found = []
    for match in COLLAB.finditer(release or ""):
        entry = LABEL_PARTNERS.get(match.group(1).strip().lower())
        if entry and entry["slug"] not in [p["slug"] for p in found]:
            found.append(entry)
    return found


def clean_url(url):
    if not url:
        return None
    url = url.split("?")[0] if "spotify.com" in url else url
    url = re.sub(r"[?&](ct|at|ls|app|ref|utm_[a-z]+|ffm|sc|srModel|tag)=[^&]*", "", url)
    url = re.sub(r"\?$", "", url)
    url = url.replace("https://geo.music.apple.com", "https://music.apple.com")
    if url.startswith("http://"):
        url = "https://" + url[len("http://") :]
    return url


def pick_cover(video_id, link, override=None, apple_match=None):
    if override:
        return override
    art = (link or {}).get("artwork") or {}
    if art.get("artwork"):
        return art["artwork"].replace("/100x100bb.jpg", "/1000x1000bb.jpg"), "apple"
    # catalogue lookup from scripts/match_apple.py: square art even when the upload lists no store.
    # it is a 1000px image, so it beats the 640px Spotify art when both exist.
    if (apple_match or {}).get("artwork"):
        return apple_match["artwork"], "apple"
    spot = (link or {}).get("spotifyArt") or {}
    if spot.get("thumb"):
        return spot["thumb"].replace("ab67616d00001e02", "ab67616d0000b273"), "spotify"
    return f"https://i.ytimg.com/vi/{video_id}/maxresdefault.jpg", "youtube"


def parse_credit(desc, artist_label, title, title_fixed=False):
    if desc and "Music provided by" in desc:
        match = re.search(r"(Track:.*?Music provided by JMS Records)", desc, re.S)
        if match:
            credit = re.sub(r"\s+\n", "\n", match.group(1)).strip()
            if title_fixed:
                # the description still carries the upload's misspelled title
                credit = re.sub(r"^Track:.*$", f"Track: {artist_label} - {title}", credit, count=1, flags=re.M)
            return credit
    return f"Track: {artist_label} - {title}\nMusic provided by JMS Records"


DRIVE_FILE = re.compile(r"drive\.google\.com/file/d/([A-Za-z0-9_-]{20,})")


def local_audio():
    """MP3s dropped into public/audio, keyed by video id or track slug."""
    found = {}
    if not os.path.isdir(AUDIO_DIR):
        return found
    for name in os.listdir(AUDIO_DIR):
        stem, ext = os.path.splitext(name)
        if ext.lower() in AUDIO_EXTENSIONS:
            found[stem.lower()] = name
    return found


def safe_filename(value):
    return re.sub(r'[\\/:*?"<>|]+', "", value).strip() or "download"


def parse_download(vid, description, audio_index, slug_value, display_name, drive_audio=None):
    """A track is downloadable when the label hosts a file, or when the upload links one."""
    for key in (vid.lower(), slug_value.lower()):
        if key in audio_index:
            name = audio_index[key]
            return {
                "url": f"/audio/{name}",
                "fileName": f"{safe_filename(display_name)}{os.path.splitext(name)[1]}",
                "source": "local",
            }

    # the compiled master folder (scripts/match_drive_audio.py)
    compiled = (drive_audio or {}).get(vid)
    if compiled and compiled.get("url"):
        return {
            "url": compiled["url"],
            "fileName": f"{safe_filename(display_name)}.mp3",
            "source": "drive",
        }

    match = DRIVE_FILE.search(description or "")
    if match:
        return {
            "url": f"https://drive.google.com/uc?export=download&id={match.group(1)}",
            "fileName": f"{safe_filename(display_name)}.mp3",
            "source": "drive",
        }
    return None


MATCH_NOISE = re.compile(r"\((?:ft|feat|with)\.?[^)]*\)", re.I)
MATCH_TAG = re.compile(r"[|\[].*$")


def match_text(value):
    """Loose form of a title for pairing our uploads with the wiki's song pages."""
    value = MATCH_TAG.sub("", value or "")
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    value = value.lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", value).strip()


def match_base(value):
    return match_text(MATCH_NOISE.sub("", MATCH_TAG.sub("", value or "")))


def attach_tempo_data(tracks, wiki):
    """Copy BPM/key off the wiki onto matching tracks.

    The wiki only documents part of the catalogue, so this stays a sparse lookup: a track
    with no entry keeps `bpm`/`key` as None and the UI simply omits them.
    """
    songs = (wiki or {}).get("songs") or []
    if not songs:
        print("wiki", "no snapshot, skipping BPM/key")
        return

    by_id = {t["id"]: t for t in tracks}
    # some wiki pages reuse one placeholder upload link across a whole album, so a video id
    # only identifies a song when exactly one page claims it
    id_uses = {}
    for song in songs:
        if song.get("videoId"):
            id_uses[song["videoId"]] = id_uses.get(song["videoId"], 0) + 1
    exact, base = {}, {}
    for track in tracks:
        exact.setdefault(match_text(track["title"]), []).append(track)
        base.setdefault(match_base(track["title"]), []).append(track)

    used = set()
    tiers = {"video": 0, "title": 0, "title-unique": 0, "base": 0, "base-unique": 0}
    for song in songs:
        if not song.get("bpm") and not song.get("key"):
            continue
        target = None
        video = song.get("videoId")
        if video and id_uses.get(video) == 1 and video in by_id:
            candidate = by_id[video]
            if candidate["id"] not in used:
                target, tier = candidate, "video"

        if target is None:
            wanted = {match_text(a) for a in song.get("artists") or []}
            for key, tier in ((match_text(song.get("name")), "title"), (match_base(song.get("name")), "base")):
                options = [t for t in (exact if tier == "title" else base).get(key, []) if t["id"] not in used]
                if not options:
                    continue
                named = [t for t in options if wanted & {match_text(a) for a in t["artists"]}]
                if len(named) == 1:
                    target, tier = named[0], tier
                    break
                if len(options) == 1 and not wanted:
                    target, tier = options[0], f"{tier}-unique"
                    break
                if len(options) == 1 and tier == "base":
                    target, tier = options[0], "base-unique"
                    break

        if target is None:
            continue
        used.add(target["id"])
        target["bpm"] = song.get("bpm")
        target["key"] = song.get("key")
        target["wiki"] = song.get("url")
        tiers[tier] = tiers.get(tier, 0) + 1

    print("wiki matched", len(used), tiers)
    print("with bpm", sum(1 for t in tracks if t.get("bpm")))
    print("with key", sum(1 for t in tracks if t.get("key")))


def load(name, required=True):
    """Read a pipeline artifact from .tmp, falling back to the committed snapshot in data/raw."""
    for base in (TMP, RAW):
        path = os.path.join(base, name)
        if os.path.exists(path):
            return json.load(open(path, encoding="utf-8"))
    if required:
        raise SystemExit(f"missing {name} — run the scrape scripts first")
    return {}


def main():
    videos = load("yt_all.json")
    details = load("details.json")
    links = load("links.json")
    apple_matches = load("apple_matches.json", required=False) or {}
    drive_audio = load("drive_audio.json", required=False) or {}
    descriptions = load("yt_desc_all.json", required=False)

    tracks = []
    used_slugs = {}
    merged_details = {}
    dead_smart = []
    presaves = []
    audio_index = local_audio()
    for video in videos:
        vid = video["id"]
        detail = details.get(vid, {})
        if isinstance(detail, list):  # older snapshot shape: [id, payload]
            detail = detail[1] if len(detail) > 1 else {}
        description = ((descriptions.get(vid) or {}).get("desc") or detail.get("desc") or "").strip()
        detail = {**detail, "desc": description}
        merged_details[vid] = detail
        link = links.get(vid, {})
        if vid in IGNORE_SMART_LINKS:
            # the description points at another release's smart link: keep the stores and the
            # store artwork out of this track rather than show someone else's
            link = {**link, "smart": {}, "artwork": None, "descApple": None, "descSpotify": None, "spotifyArt": None}
        smart = link.get("smart") or {}

        raw_title = video.get("title") or ""
        upload_override = UPLOAD_OVERRIDES.get(vid)
        if vid in SKIP_UPLOADS or (" - " not in raw_title and not upload_override):  # teasers, announcements, compilations
            continue

        artist_label, title, genre, release_tag = parse_title(raw_title)
        if upload_override:
            artist_label = upload_override.get("artist", artist_label)
            title = upload_override.get("title", title)
            genre = upload_override.get("genre", genre)
            release_tag = upload_override.get("release", release_tag)
        genres_of_track = split_genres(genre)
        title_aliases = list(TITLE_ALIASES.get(vid, ()))
        if vid in TITLE_OVERRIDES and TITLE_OVERRIDES[vid] != title:
            # the upload's own wording stays searchable and matchable (Drive masters, credits)
            if title not in title_aliases:
                title_aliases.append(title)
            title = TITLE_OVERRIDES[vid]
        if not title:
            continue
        release, is_ep = clean_release(RELEASE_OVERRIDES.get(vid, release_tag))
        artists, label_features = split_artists(artist_label) if artist_label else ([], [])
        if not artists:
            artists = ["JMS Records"]

        remixers, remix_kind = parse_remix(title)
        features = label_features + [f for f in parse_title_features(title)]
        features = [f for f in dict.fromkeys(features) if f not in artists and f not in remixers]
        remixers = [r for r in dict.fromkeys(remixers) if r not in artists]

        duration = parse_length(video.get("length"))
        views, age = parse_catalog_row(video.get("rows") or [video.get("views", ""), video.get("age", "")])
        published = (detail.get("date") or "")[:10]

        cover, cover_source = pick_cover(vid, link, COVER_OVERRIDES.get(vid), apple_matches.get(vid))

        spotify_id = link.get("descSpotify")
        smart_match = None if vid in IGNORE_SMART_LINKS else SMART_LINK.search(detail.get("desc") or "")
        spotify_url = smart.get("spotify")
        if not spotify_url and spotify_id:
            spotify_url = f"https://open.spotify.com/{spotify_id['kind']}/{spotify_id['id']}"

        stream = {
            "youtube": f"https://www.youtube.com/watch?v={vid}",
            "spotify": clean_url(spotify_url),
            "appleMusic": clean_url(
                smart.get("apple") or smart.get("itunes") or link.get("descAppleUrl") or (apple_matches.get(vid) or {}).get("url")
            ),
            "youtubeMusic": clean_url(smart.get("youtubemusic") or link.get("ytMusic")),
            "amazonMusic": clean_url(smart.get("amazon")),
            "tidal": clean_url(smart.get("tidal")),
            "deezer": clean_url(smart.get("deezer")),
            "soundcloud": clean_url(smart.get("soundcloud")),
            "smart": smart_match.group(0) if smart_match else None,
        }
        for platform, url in list(stream.items()):
            if isinstance(url, str) and AUTH_URL.search(url):
                stream[platform] = None
        if link.get("presave"):
            # not on the stores yet: the upload's link is a pre-save handshake
            presaves.append((vid, stream["smart"]))
        for platform, url in LINK_OVERRIDES.get(vid, {}).items():
            stream[platform] = url
        if (
            smart_match
            and not link.get("presave")
            and not any(
                stream[key] for key in ("spotify", "appleMusic", "youtubeMusic", "amazonMusic", "tidal", "deezer")
            )
        ):
            dead_smart.append((vid, smart_match.group(0)))

        base_slug = slug(f"{artist_label or 'jms records'}-{title}")
        if not base_slug:
            base_slug = f"track-{vid.lower()}"
        if base_slug in used_slugs:
            base_slug = f"{base_slug}-{vid[:6].lower()}"
        used_slugs[base_slug] = vid

        tracks.append(
            {
                "id": vid,
                "slug": base_slug,
                "title": title,
                "titleAliases": title_aliases,
                "artistLabel": artist_label or "JMS Records",
                "artists": artists,
                "features": features,
                "remixers": remixers,
                "remixKind": remix_kind,
                "genres": genres_of_track,
                "genreSlugs": [slug(name) for name in genres_of_track],
                "release": release,
                "isEp": is_ep,
                "duration": duration,
                "views": views,
                "published": published,
                "cover": cover,
                "coverSource": cover_source,
                "links": stream,
                "download": parse_download(
                    vid,
                    detail.get("desc") or "",
                    audio_index,
                    base_slug,
                    f"{artist_label or 'JMS Records'} - {title}",
                    drive_audio,
                ),
                "credit": parse_credit(detail.get("desc"), artist_label, title, vid in TITLE_OVERRIDES),
                "description": (detail.get("desc") or "").strip(),
                "bpm": None,
                "key": None,
                "wiki": None,
                "partners": [p["slug"] for p in parse_partners(release)],
            }
        )

    tracks.sort(key=lambda t: (t["published"], t["views"]), reverse=True)
    attach_tempo_data(tracks, load("wiki_songs.json", required=False))

    # ---------- genres ----------
    genres = {}
    for t in tracks:
        for name, key in zip(t["genres"], t["genreSlugs"]):
            entry = genres.setdefault(key, {"slug": key, "name": name, "count": 0, "views": 0})
            entry["count"] += 1
            entry["views"] += t["views"]

    # ---------- artists ----------
    avatars = load("avatars.json", required=False)
    avatars_by_slug = {slug(name): info for name, info in avatars.items()}
    artists = {}
    for t in tracks:
        # remixers and featured artists are credited on the release too, so they belong on the roster
        credits = [(name, "artist") for name in t["artists"]]
        credits += [(name, "remixer") for name in t["remixers"]]
        credits += [(name, "featured") for name in t["features"]]
        for name, role in credits:
            display = ARTIST_MERGES.get(slug(name), name)
            key = slug(display)
            if not key:
                continue
            entry = artists.setdefault(
                key,
                {
                    "slug": key,
                    "name": display,
                    "aliases": [],
                    "trackCount": 0,
                    "remixCount": 0,
                    "featureCount": 0,
                    "views": 0,
                    "genres": {},
                    "tracks": [],
                },
            )
            if name != display and name not in entry["aliases"]:
                entry["aliases"].append(name)
            entry["trackCount"] += 1
            if role == "remixer":
                entry["remixCount"] += 1
            elif role == "featured":
                entry["featureCount"] += 1
            entry["views"] += t["views"]
            entry["tracks"].append(t["id"])
            for name in t["genres"]:
                entry["genres"][name] = entry["genres"].get(name, 0) + 1

    for entry in artists.values():
        top = sorted(entry["genres"].items(), key=lambda kv: kv[1], reverse=True)
        entry["genres"] = [g for g, _ in top]
        entry["cover"] = next(
            (tr["cover"] for tr in tracks if tr["id"] == entry["tracks"][0]),
            f"/logo.png",
        )
        entry["url"] = f"/artists/{entry['slug']}"

        # profile picture comes from the artist's own channel, tagged in the upload descriptions
        profile = {**(avatars_by_slug.get(entry["slug"]) or {}), **ARTIST_AVATAR_OVERRIDES.get(entry["slug"], {})}
        entry["avatar"] = profile.get("avatar")
        entry["handle"] = profile.get("handle")
        entry["channelUrl"] = (
            f"https://www.youtube.com/{profile['handle']}" if profile.get("handle") else None
        )
        entry["avatarSource"] = "youtube" if profile.get("avatar") else None

    total_views = sum(t["views"] for t in tracks)

    # ---------- label partners ----------
    label_avatars = load("label_avatars.json", required=False)
    partner_meta = {}
    for entry in LABEL_PARTNERS.values():
        partner_meta.setdefault(entry["slug"], {"name": entry["name"], "handle": entry["handle"]})
    partners = {}
    for t in tracks:
        for partner_slug in t["partners"]:
            meta = partner_meta[partner_slug]
            entry = partners.setdefault(
                partner_slug,
                {
                    "slug": partner_slug,
                    "name": meta["name"],
                    "handle": meta["handle"],
                    "channelUrl": f"https://www.youtube.com/{meta['handle']}" if meta["handle"] else None,
                    "count": 0,
                    "views": 0,
                    "tracks": [],
                    "genres": {},
                    "avatar": None,
                },
            )
            entry["count"] += 1
            entry["views"] += t["views"]
            entry["tracks"].append(t["id"])
            for name in t["genres"]:
                entry["genres"][name] = entry["genres"].get(name, 0) + 1

    for entry in partners.values():
        entry["genres"] = [g for g, _ in sorted(entry["genres"].items(), key=lambda kv: kv[1], reverse=True)]
        entry["cover"] = next((tr["cover"] for tr in tracks if tr["id"] == entry["tracks"][0]), "/logo.png")

        # profile picture and channel come from scripts/scrape_label_avatars.py, which also
        # discovers the handle for partners that were never tagged in a description
        art = label_avatars.get(entry["slug"]) or {}
        if art.get("handle"):
            entry["handle"] = art["handle"]
        entry["channelUrl"] = f"https://www.youtube.com/{entry['handle']}" if entry["handle"] else None
        entry["avatar"] = art.get("avatar")

    # ---------- albums ----------
    albums = {}
    for key, meta in ALBUMS.items():
        # punctuation is flattened on both sides, so "JMS vs TIRU. Release (R3)" still belongs
        # to the "JMS vs. TIRU" album
        tags = [match_key(tag) for tag in meta.get("tags") or []]
        members = [t for t in tracks if any(tag in match_key(t.get("release")) for tag in tags)]
        if not members:
            continue
        members.sort(key=lambda t: (t["published"], t["views"]), reverse=True)
        rounds = {}
        for track in members:
            hit = ROUND.search(track.get("description") or "")
            if not hit:
                continue
            number = int(hit.group(1))
            theme = hit.group(2).strip().rstrip(".,;:")
            entry = rounds.setdefault(
                number,
                {"number": number, "theme": theme, "label": f"Round {number}: {theme}", "tracks": []},
            )
            entry["tracks"].append(track["id"])
        anchor = next((t for t in members if t["slug"] == meta.get("coverFrom")), members[0])
        albums[key] = {
            "slug": key,
            "title": meta["title"],
            "blurb": meta.get("blurb") or "",
            "playlist": meta.get("playlist"),
            "featured": bool(meta.get("featured")),
            "tracks": [t["id"] for t in members],
            "rounds": [rounds[number] for number in sorted(rounds)],
            "count": len(members),
            "views": sum(t["views"] for t in members),
            "cover": meta.get("art") or anchor["cover"],
            "coverTrack": anchor["slug"],
            "first": min(t["published"] for t in members),
            "last": max(t["published"] for t in members),
            "artists": list(
                dict.fromkeys(name for t in members for name in (*t["artists"], *t["features"], *t["remixers"]))
            ),
            "url": f"/albums/{key}",
        }

    payload = {
        "generated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"),
        "channel": CHANNEL,
        "stats": {
            "tracks": len(tracks),
            "artists": len(artists),
            "genres": len(genres),
            "views": total_views,
            "artistAvatars": sum(1 for a in artists.values() if a["avatar"]),
            "partners": len(partners),
        },
        "tracks": tracks,
        "artists": sorted(artists.values(), key=lambda a: a["trackCount"], reverse=True),
        "genres": sorted(genres.values(), key=lambda g: g["count"], reverse=True),
        "partners": sorted(partners.values(), key=lambda p: (-p["count"], p["name"])),
        "albums": album_order(albums.values()),
    }

    out_dir = os.path.join(BASE, "src", "data")
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "jms.json"), "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))

    raw_dir = os.path.join(BASE, "data", "raw")
    os.makedirs(raw_dir, exist_ok=True)
    with open(os.path.join(raw_dir, "tracks.raw.json"), "w", encoding="utf-8") as fh:
        json.dump(tracks, fh, ensure_ascii=False, indent=1)

    # keep the scrape inputs alongside the output so the dataset can be rebuilt offline
    for name in (
        "yt_all.json",
        "links.json",
        "avatars.json",
        "label_avatars.json",
        "apple_matches.json",
        "drive_audio.json",
    ):
        src = os.path.join(TMP, name)
        if os.path.exists(src):
            dst = os.path.join(raw_dir, name)
            if not os.path.exists(dst) or os.path.getmtime(src) > os.path.getmtime(dst):
                with open(src, encoding="utf-8") as fin, open(dst, "w", encoding="utf-8") as fout:
                    json.dump(json.load(fin), fout, ensure_ascii=False)
    with open(os.path.join(raw_dir, "details.json"), "w", encoding="utf-8") as fh:
        json.dump(merged_details, fh, ensure_ascii=False)

    print("tracks", len(tracks), "artists", len(artists), "genres", len(genres))
    print("with spotify", sum(1 for t in tracks if t["links"]["spotify"]))
    print("with apple", sum(1 for t in tracks if t["links"]["appleMusic"]))
    print("no genre", sum(1 for t in tracks if not t["genres"]))
    for vid, url in dead_smart:
        print(f"warning: smart link resolved to no store: {vid} {url}")
    for vid, url in presaves:
        print(f"note: pre-save smart link, release not on stores yet: {vid} {url}")
    print("sizes", os.path.getsize(os.path.join(out_dir, "jms.json")))


if __name__ == "__main__":
    main()
