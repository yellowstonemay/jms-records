import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { artists, artistImage, artistTenure } from '../lib/data'
import { formatViews } from '../lib/format'
import { SearchIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'

const SORTS = [
  { value: 'releases', label: 'Most releases' },
  { value: 'views', label: 'Most viewed' },
  { value: 'released', label: 'Recently released' },
  { value: 'tenure', label: 'Longest tenure' },
  { value: 'newest', label: 'Newest artists' },
  { value: 'name', label: 'A – Z' },
] as const

type Sort = (typeof SORTS)[number]['value']

export function ArtistsPage() {
  useTitle('Artists')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('releases')

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const pool = needle ? artists.filter((artist) => artist.name.toLowerCase().includes(needle)) : artists
    return [...pool].sort((a, b) => {
      if (sort === 'views') return b.views - a.views || a.name.localeCompare(b.name)
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'released' || sort === 'tenure' || sort === 'newest') {
        const span = artistTenure(a)
        const other = artistTenure(b)
        if (sort === 'released') {
          // latest release on the label, whether or not the artist is new to it
          if (!span.latest) return other.latest ? 1 : a.name.localeCompare(b.name)
          if (!other.latest) return -1
          return other.latest.localeCompare(span.latest) || a.name.localeCompare(b.name)
        }
        if (sort === 'tenure') {
          // longest gap between an artist's first and latest release
          return (
            other.days - span.days || span.first.localeCompare(other.first) || a.name.localeCompare(b.name)
          )
        }
        // newest: latest first release, undated artists last
        if (!span.first) return other.first ? 1 : a.name.localeCompare(b.name)
        if (!other.first) return -1
        return other.first.localeCompare(span.first) || a.name.localeCompare(b.name)
      }
      return b.trackCount - a.trackCount || a.name.localeCompare(b.name)
    })
  }, [query, sort])

  return (
    <div className="page artists-page">
      <header className="page-head">
        <span className="section-kicker">The roster</span>
        <h1>Artists</h1>
        <p>
          Every artist credited on a JMS Records release — {artists.length} names. Open a profile to see everything
          they have put out with the label, including appearances as a featured artist.
        </p>
      </header>

      <div className="toolbar">
        <div className="toolbar-search">
          <SearchIcon size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search artists"
            aria-label="Search artists"
          />
        </div>
        <span className="toolbar-count">
          {list.length} of {artists.length} artists
        </span>
        <label className="select-wrap">
          <span className="sr-only">Sort artists</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {list.length ? (
        <div className="artist-grid">
          {list.map((artist) => (
            <Link key={artist.slug} to={`/artists/${artist.slug}`} className="artist-card">
              <span className={`artist-avatar ${artist.avatar ? 'is-photo' : 'is-art'}`}>
                <img src={artistImage(artist)} alt="" loading="lazy" />
                <span className="artist-avatar-ring" aria-hidden />
              </span>
              <span className="artist-card-body">
                <strong>{artist.name}</strong>
                <span className="artist-card-meta">
                  {artist.trackCount} {artist.trackCount === 1 ? 'release' : 'releases'}
                  {artist.remixCount ? ` · ${artist.remixCount} remix${artist.remixCount === 1 ? '' : 'es'}` : ''}
                  {artist.featureCount ? ` · ${artist.featureCount} feature${artist.featureCount === 1 ? '' : 's'}` : ''} ·{' '}
                  {formatViews(artist.views)}
                </span>
                {artist.genres.length ? <span className="artist-card-genres">{artist.genres.slice(0, 2).join(' · ')}</span> : null}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No artists found</h3>
          <p>Nobody on the roster matches “{query}”.</p>
          <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      )}
    </div>
  )
}
