import raw from '../data/jms.json'
import type { Artist, Dataset, Genre, Track } from '../types'

export const data = raw as unknown as Dataset

export const tracks: Track[] = data.tracks
export const artists: Artist[] = data.artists
export const genres: Genre[] = data.genres

const trackById = new Map(tracks.map((t) => [t.id, t]))
const trackBySlug = new Map(tracks.map((t) => [t.slug, t]))
const artistBySlug = new Map(artists.map((a) => [a.slug, a]))
const genreBySlug = new Map(genres.map((g) => [g.slug, g]))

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

/** Resolve any credited name (including a shorthand) to its artist. */
export const findArtist = (name: string) => artistByName.get(name.trim().toLowerCase())

export const latestTracks = tracks.slice(0, 12)

export const topGenres = genres.slice(0, 18)

export const featuredArtists = [...artists].sort((a, b) => b.views - a.views).slice(0, 10)

export function tracksByArtist(artist: Artist): Track[] {
  return artist.tracks.map((id) => trackById.get(id)).filter((t): t is Track => Boolean(t))
}

export function tracksByGenre(slug: string): Track[] {
  return tracks.filter((t) => t.genreSlug === slug)
}

/** Profile picture from the artist's own channel, falling back to their latest release art. */
export function artistImage(artist: Artist): string {
  return artist.avatar || artist.cover || data.channel.logo
}

export function relatedTracks(track: Track, limit = 5): Track[] {
  // compare on the artist entry so shorthand credits still line up
  const slugs = new Set(
    [...track.artists, ...track.remixers].map((name) => findArtist(name)?.slug ?? `name:${name.toLowerCase()}`),
  )
  const creditSlugs = (t: Track) =>
    [...t.artists, ...t.remixers].map((name) => findArtist(name)?.slug ?? `name:${name.toLowerCase()}`)

  const sameArtist = tracks.filter((t) => t.id !== track.id && creditSlugs(t).some((slug) => slugs.has(slug)))
  const sameGenre = tracks.filter(
    (t) => t.id !== track.id && t.genreSlug === track.genreSlug && !sameArtist.some((s) => s.id === t.id),
  )
  return [...sameArtist, ...sameGenre].slice(0, limit)
}
