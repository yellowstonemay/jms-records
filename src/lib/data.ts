import raw from '../data/jms.json'
import type { Album, AlbumRound, Artist, Dataset, Genre, Partner, Track } from '../types'

export const data = raw as unknown as Dataset

export const tracks: Track[] = data.tracks
export const artists: Artist[] = data.artists
export const genres: Genre[] = data.genres
export const partners: Partner[] = data.partners
export const albums: Album[] = data.albums ?? []

const trackById = new Map(tracks.map((t) => [t.id, t]))
const trackBySlug = new Map(tracks.map((t) => [t.slug, t]))
const artistBySlug = new Map(artists.map((a) => [a.slug, a]))
const genreBySlug = new Map(genres.map((g) => [g.slug, g]))
const partnerBySlug = new Map(partners.map((p) => [p.slug, p]))

// credit name -> artist, including shorthand names like "JT11D" for Juicy The 11th Dragon
const artistByName = new Map<string, Artist>()
for (const artist of artists) {
  artistByName.set(artist.name.toLowerCase(), artist)
  for (const alias of artist.aliases ?? []) artistByName.set(alias.toLowerCase(), artist)
}

export const getTrack = (slug: string) => trackBySlug.get(slug)
export const getTrackById = (id: string) => trackById.get(id)
export const getArtist = (slug: string) => artistBySlug.get(slug)
export const getGenre = (slug: string) => genreBySlug.get(slug)
export const getPartner = (slug: string) => partnerBySlug.get(slug)

/** Resolve any credited name (including a shorthand) to its artist. */
export const findArtist = (name: string) => artistByName.get(name.trim().toLowerCase())

export const latestTracks = tracks.slice(0, 12)

export const topGenres = genres.slice(0, 18)

export const featuredArtists = [...artists].sort((a, b) => b.views - a.views).slice(0, 10)

export function tracksByArtist(artist: Artist): Track[] {
  return artist.tracks.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t))
}

/** First and latest credited release per artist, plus the span between them. */
export interface ArtistTenure {
  first: string
  latest: string
  /** days between the first and latest release */
  days: number
}

const artistSpan = new Map<string, ArtistTenure>()
for (const artist of artists) {
  let first = ''
  let latest = ''
  for (const id of artist.tracks) {
    const published = trackById.get(id)?.published
    if (!published) continue
    if (!first || published < first) first = published
    if (!latest || published > latest) latest = published
  }
  const days = first && latest ? Math.round((Date.parse(latest) - Date.parse(first)) / 86_400_000) : 0
  artistSpan.set(artist.slug, { first, latest, days })
}

export const artistTenure = (artist: Artist): ArtistTenure =>
  artistSpan.get(artist.slug) ?? { first: '', latest: '', days: 0 }

export function tracksByGenre(slug: string): Track[] {
  return tracks.filter((t) => t.genreSlugs.includes(slug))
}

export function tracksByPartner(partner: Partner): Track[] {
  return partner.tracks.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t))
}

export const getAlbum = (slug: string) => albums.find((album) => album.slug === slug)

/** Album tracklist, newest first, in the order the build wrote it. */
export function tracksByAlbum(album: Album): Track[] {
  return album.tracks.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t))
}

/** One round of an event album, newest first. */
export function tracksByRound(round: AlbumRound): Track[] {
  return round.tracks.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t))
}

/** Every release credited to more than one label, newest first. */
export const collabTracks: Track[] = tracks
  .filter((t) => t.partners.length > 0)
  .sort((a, b) => b.published.localeCompare(a.published))

/** Profile picture from the artist's own channel, falling back to their latest release art. */
export function artistImage(artist: Artist): string {
  return artist.avatar || artist.cover || data.channel.logo
}

export function relatedTracks(track: Track, limit = 5): Track[] {
  // compare on the artist entry so shorthand credits still line up
  const creditNames = (t: Track) => [...t.artists, ...t.remixers, ...t.features]
  const slugs = new Set(creditNames(track).map((name) => findArtist(name)?.slug ?? `name:${name.toLowerCase()}`))
  const creditSlugs = (t: Track) =>
    creditNames(t).map((name) => findArtist(name)?.slug ?? `name:${name.toLowerCase()}`)

  const sameArtist = tracks.filter((t) => t.id !== track.id && creditSlugs(t).some((slug) => slugs.has(slug)))
  const sameGenre = tracks.filter(
    (t) =>
      t.id !== track.id &&
      t.genreSlugs.some((slug) => track.genreSlugs.includes(slug)) &&
      !sameArtist.some((s) => s.id === t.id),
  )
  return [...sameArtist, ...sameGenre].slice(0, limit)
}
