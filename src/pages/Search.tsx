import type { FormEvent } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { artists, genres, tracks } from '../lib/data'
import { searchTracks } from '../lib/search'
import { TrackRow } from '../components/TrackRow'
import { SearchIcon, ArrowIcon } from '../components/Icons'
import { ScrollRow } from '../components/ScrollRow'
import { useTitle } from '../lib/useTitle'

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [draft, setDraft] = useState(query)

  useEffect(() => {
    setDraft(query)
  }, [query])

  useTitle(query ? `Search: ${query}` : 'Search')
  const hits = useMemo(() => (query.trim() ? searchTracks(query) : []), [query])
  const results = hits.map((hit) => hit.track)
  const matchedArtists = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return []
    const names = Array.from(new Set(results.flatMap((track) => track.artists)))
    return names
      .map((name) => artists.find((artist) => artist.name.toLowerCase() === name.toLowerCase()))
      .filter((artist): artist is NonNullable<typeof artist> => Boolean(artist))
      .slice(0, 8)
  }, [query, results])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setParams(draft.trim() ? { q: draft.trim() } : {}, { replace: true })
  }

  const suggestions = genres.slice(0, 12)

  return (
    <div className="page search-page">
      <header className="page-head">
        <span className="section-kicker">Search</span>
        <h1>
          {query ? (
            <>
              Results for “<span className="accent-text">{query}</span>”
            </>
          ) : (
            'Find something to score your video'
          )}
        </h1>
        <p>
          {query
            ? `${results.length} ${results.length === 1 ? 'track' : 'tracks'} across ${tracks.length} releases.`
            : 'Search by track, artist or genre. Press “/” anywhere on the site to jump into search.'}
        </p>
      </header>

      <form className="search-hero" onSubmit={submit} role="search">
        <SearchIcon size={20} />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Try “melodic dubstep”, “RedGalaxy5”, “progressive house”…"
          aria-label="Search"
          autoFocus
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
      </form>

      {!query && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-kicker">Popular genres</span>
              <h2>Start with a sound</h2>
            </div>
          </div>
          <ScrollRow label="genres">
            {suggestions.map((genre) => (
              <Link key={genre.slug} to={`/music?genre=${genre.slug}`} className="chip chip-soft">
                {genre.name}
                <span className="chip-count">{genre.count}</span>
              </Link>
            ))}
          </ScrollRow>
        </section>
      )}

      {query && matchedArtists.length > 0 && (
        <div className="artist-hits">
          <span className="artist-hits-label">Artists</span>
          {matchedArtists.map((artist) => (
            <Link key={artist.slug} to={`/artists/${artist.slug}`} className="artist-hit">
              {artist.name}
              <ArrowIcon size={12} />
            </Link>
          ))}
        </div>
      )}

      {query && results.length > 0 && (
        <div className="track-table">
          <div className="track-table-head" aria-hidden>
            <span>Play</span>
            <span>Track</span>
            <span>Genre</span>
            <span>BPM</span>
            <span>Key</span>
            <span>Length</span>
            <span>Plays</span>
            <span>Released</span>
            <span>Links</span>
          </div>
          <ul className="track-list">
            {results.slice(0, 100).map((track, index) => (
              <TrackRow key={track.id} track={track} index={index} queue={results} />
            ))}
          </ul>
        </div>
      )}

      {query && results.length === 0 && (
        <div className="empty-state">
          <h3>No tracks found for “{query}”</h3>
          <p>Check the spelling, or browse every genre instead.</p>
          <Link to="/music" className="btn btn-ghost">
            Browse all music
          </Link>
        </div>
      )}
    </div>
  )
}
