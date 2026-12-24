import { artists, tracks } from './data'
import type { Artist, Track } from '../types'

/** Strip everything that is not a letter or digit so "ba.r", "Bass-House" and "bass house" all line up. */
const squash = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '')

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 2) return false
  let index = 0
  for (const char of haystack) {
    if (char === needle[index]) index += 1
    if (index === needle.length) return true
  }
  return false
}

export type SearchHit = { track: Track; score: number }

export function searchTracks(query: string, pool: Track[] = tracks): SearchHit[] {
  const needle = squash(query)
  if (!needle) return pool.map((track) => ({ track, score: 0 }))

  const hits: SearchHit[] = []
  for (const track of pool) {
    const title = squash(track.title)
    const aliases = (track.titleAliases ?? []).map(squash)
    const genres = track.genres.map(squash)
    const artist = squash(track.artistLabel)
    let score = 0

    if (title === needle) score = 100
    else if (title.startsWith(needle)) score = 92
    else if (title.includes(needle)) score = 78
    else if (aliases.some((alias) => alias === needle)) score = 100
    else if (aliases.some((alias) => alias.startsWith(needle))) score = 92
    else if (aliases.some((alias) => alias.includes(needle))) score = 78
    else if (artist === needle) score = 74
    else if (artist.startsWith(needle)) score = 68
    else if (artist.includes(needle)) score = 58
    else if (genres.some((genre) => genre.startsWith(needle))) score = 48
    else if (genres.some((genre) => genre.includes(needle))) score = 40
    else if (isSubsequence(needle, title)) score = 24
    else if (isSubsequence(needle, artist)) score = 18

    if (score > 0) hits.push({ track, score })
  }

  return hits.sort((a, b) => b.score - a.score || b.track.views - a.track.views || b.track.published.localeCompare(a.track.published))
}

export function searchArtists(query: string, pool: Artist[] = artists): Artist[] {
  const needle = squash(query)
  if (!needle) return []
  return pool
    .map((artist) => {
      const name = squash(artist.name)
      const alias = (artist.aliases ?? []).some((value) => squash(value) === needle)
      const score =
        name === needle || alias ? 3 : name.startsWith(needle) ? 2 : name.includes(needle) ? 1 : 0
      return { artist, score }
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || b.artist.views - a.artist.views)
    .map((hit) => hit.artist)
}

export function searchEverything(query: string): { tracks: SearchHit[]; artists: Artist[] } {
  return { tracks: searchTracks(query), artists: searchArtists(query) }
}
