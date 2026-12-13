export type Track = {
  id: string
  slug: string
  title: string
  artistLabel: string
  artists: string[]
  features: string[]
  remixers: string[]
  remixKind: string | null
  genre: string
  genreSlug: string
  release: string
  isEp: boolean
  duration: number
  views: number
  published: string
  cover: string
  coverSource: 'apple' | 'spotify' | 'youtube' | 'custom'
  links: {
    youtube: string
    spotify: string | null
    appleMusic: string | null
    youtubeMusic: string | null
    amazonMusic: string | null
    tidal: string | null
    deezer: string | null
    soundcloud: string | null
    smart: string | null
  }
  credit: string
  description: string
  /** present only when the label hosts or links the audio file */
  download: { url: string; fileName: string; source: 'local' | 'drive' } | null
  /** tempo in BPM, when the JMS wiki documents it */
  bpm: number | null
  /** musical key such as "F♯ Minor", when the JMS wiki documents it */
  key: string | null
  /** wiki page the tempo/key came from */
  wiki: string | null
  /** slugs of any labels co-releasing this track with JMS */
  partners: string[]
}

export type Artist = {
  slug: string
  name: string
  trackCount: number
  remixCount: number
  /** releases this artist is credited as a feature on */
  featureCount: number
  views: number
  genres: string[]
  tracks: string[]
  cover: string
  url: string
  avatar: string | null
  handle: string | null
  channelUrl: string | null
  avatarSource: 'youtube' | null
  /** shorthand names the catalogue uses for this artist, e.g. "JT11D" */
  aliases: string[]
}

export type Genre = {
  slug: string
  name: string
  count: number
  views: number
}

/** Another label that co-released with JMS. */
export type Partner = {
  slug: string
  name: string
  handle: string | null
  channelUrl: string | null
  count: number
  views: number
  tracks: string[]
  genres: string[]
  cover: string
  /** channel profile picture downloaded by scripts/scrape_label_avatars.py */
  avatar: string | null
}

/** A curated album or label series. Membership comes from the release tag, not a hand-written list. */
export type Album = {
  slug: string
  title: string
  blurb: string
  /** YouTube playlist the album was published as, when there is one */
  playlist: string | null
  /** the collection the label wants in front of visitors */
  featured: boolean
  /** video ids, newest first */
  tracks: string[]
  count: number
  views: number
  cover: string
  /** slug of the release the cover came from */
  coverTrack: string
  first: string
  last: string
  /** credited names, in order of appearance */
  artists: string[]
  genres: string[]
  url: string
}

export type Dataset = {
  generated: string
  channel: {
    name: string
    handle: string
    url: string
    tagline: string
    description: string
    logo: string
    /** Google Form artists use to submit a demo */
    demoForm: string
    /** Discord server invite */
    discord: string
    /** JMS Records Fandom wiki */
    wiki: string
    /** Google Slides deck previewing upcoming releases */
    upcoming: string
  }
  stats: { tracks: number; artists: number; genres: number; views: number; artistAvatars: number; partners: number }
  tracks: Track[]
  artists: Artist[]
  genres: Genre[]
  partners: Partner[]
  albums: Album[]
}
