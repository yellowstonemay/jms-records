import type { FormEvent } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { data, genres, getGenre, tracks } from '../lib/data'
import { searchTracks } from '../lib/search'
import { TrackRow } from '../components/TrackRow'
import { ScrollRow } from '../components/ScrollRow'
import { SearchIcon, CloseIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'
import type { Track } from '../types'

const PAGE_SIZE = 40
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'popular', label: 'Most viewed' },
  { value: 'az', label: 'A – Z' },
] as const

export function MusicPage() {
  const [params, setParams] = useSearchParams()
  const genreSlug = params.get('genre') ?? ''
  const sort = (params.get('sort') ?? 'newest') as (typeof SORTS)[number]['value']
  const urlQuery = params.get('q') ?? ''
  const [query, setQuery] = useState(urlQuery)
  const [visible, setVisible] = useState(PAGE_SIZE)

  useEffect(() => {
    setQuery(urlQuery)
  }, [urlQuery])

  useEffect(() => {
    setVisible(PAGE_SIZE)
  }, [genreSlug, sort, urlQuery])

  useTitle(genreSlug ? 'Music' : 'All music')
  const activeGenre = genreSlug ? getGenre(genreSlug) : undefined

  const results = useMemo(() => {
    const pool = genreSlug ? tracks.filter((track) => track.genreSlugs.includes(genreSlug)) : tracks
    let list: Track[] = urlQuery ? searchTracks(urlQuery, pool).map((hit) => hit.track) : [...pool]
    if (sort === 'popular') list = list.sort((a, b) => b.views - a.views)
    else if (sort === 'oldest') list = list.sort((a, b) => a.published.localeCompare(b.published))
    else if (sort === 'az') list = list.sort((a, b) => a.title.localeCompare(b.title))
    return list
  }, [genreSlug, sort, urlQuery])

  const shown = results.slice(0, visible)

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const onSearch = (event: FormEvent) => {
    event.preventDefault()
    update('q', query.trim())
  }

  return (
    <div className="page music-page">
      <header className="page-head">
        <span className="section-kicker">The catalogue</span>
        <h1>All music</h1>
        <p>
          {activeGenre ? `${activeGenre.count} ${activeGenre.name} releases` : `${tracks.length} free-to-use releases`} from{' '}
          {data.stats.artists} artists. Press play on any row — the player follows
          you around the site.
        </p>
      </header>

      <div className="toolbar">
        <form className="toolbar-search" onSubmit={onSearch} role="search">
          <SearchIcon size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search this catalogue"
            aria-label="Search this catalogue"
          />
          {urlQuery ? (
            <button
              type="button"
              className="icon-btn ghost"
              aria-label="Clear search"
              onClick={() => {
                setQuery('')
                update('q', '')
              }}
            >
              <CloseIcon size={15} />
            </button>
          ) : null}
        </form>

        <label className="select-wrap">
          <span className="sr-only">Sort releases</span>
          <select value={sort} onChange={(event) => update('sort', event.target.value)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ScrollRow label="genres" trackRole="list">
        <button
          type="button"
          role="listitem"
          className={`chip ${!genreSlug ? 'is-active' : ''}`}
          onClick={() => update('genre', '')}
        >
          All genres
        </button>
        {genres.slice(0, 26).map((genre) => (
          <button
            key={genre.slug}
            type="button"
            role="listitem"
            className={`chip ${genreSlug === genre.slug ? 'is-active' : ''}`}
            onClick={() => update('genre', genre.slug === genreSlug ? '' : genre.slug)}
          >
            {genre.name}
            <span className="chip-count">{genre.count}</span>
          </button>
        ))}
      </ScrollRow>

      <div className="result-bar">
        <span>
          {results.length} {results.length === 1 ? 'track' : 'tracks'}
          {urlQuery ? ` matching “${urlQuery}”` : ''}
        </span>
        {(genreSlug || urlQuery) && (
          <button
            type="button"
            className="link-clear"
            onClick={() => {
              setQuery('')
              setParams(new URLSearchParams(sort === 'newest' ? {} : { sort }), { replace: true })
            }}
          >
            Reset filters
          </button>
        )}
      </div>

      <div className="track-table">
        <div className="track-table-head" aria-hidden>
          <span>Play</span>
          <span>Track</span>
          <span>Genre</span>
          <span>BPM</span>
          <span>Key</span>
          <span>Length</span>
          <span>Views</span>
          <span>Released</span>
          <span>Links</span>
        </div>

        {shown.length ? (
          <ul className="track-list">
            {shown.map((track, index) => (
              <TrackRow key={track.id} track={track} index={index} queue={shown} />
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <h3>Nothing here yet</h3>
            <p>No releases match that search. Try a different genre or clear the filters.</p>
            <Link to="/music" className="btn btn-ghost">
              Back to all music
            </Link>
          </div>
        )}
      </div>

      {visible < results.length && (
        <div className="load-more">
          <button type="button" className="btn btn-ghost" onClick={() => setVisible((value) => value + PAGE_SIZE)}>
            Load {Math.min(PAGE_SIZE, results.length - visible)} more
          </button>
          <span>
            Showing {shown.length} of {results.length}
          </span>
        </div>
      )}
    </div>
  )
}
