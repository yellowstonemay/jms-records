export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '--:--'
  const seconds = Math.floor(totalSeconds % 60)
  const minutes = Math.floor(totalSeconds / 60) % 60
  const hours = Math.floor(totalSeconds / 3600)
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`
}

export function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(value % 1_000 === 0 ? 0 : 1)}K`
  return String(value)
}

export function formatViews(value: number): string {
  return `${formatCount(value)} ${value === 1 ? 'view' : 'views'}`
}

export function formatDate(iso: string): string {
  if (!iso) return 'Date unknown'
  const date = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return 'Date unknown'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—'
  const date = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** "Dec 2022" — month-level dates for things like how long an artist has been on the label. */
export function formatMonth(iso: string): string {
  if (!iso) return '—'
  const date = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export function spotifySearchUrl(query: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`
}

export function appleSearchUrl(query: string): string {
  return `https://music.apple.com/us/search?term=${encodeURIComponent(query)}`
}

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

/** Mirrors the pipeline's slug() for the ASCII artist names that appear as aliases. */
export function creditSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/['`’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Initials for a partner label's avatar tile, e.g. "Nova Pulse Records" -> "NP". */
export function partnerMonogram(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 1)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}
