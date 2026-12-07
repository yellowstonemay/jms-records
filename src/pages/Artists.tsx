import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { artists, artistImage } from '../lib/data'
import { formatCount } from '../lib/format'
import { SearchIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'

export function ArtistsPage() {
  useTitle('Artists')
  const [query, setQuery] = useState('')

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const pool = needle ? artists.filter((artist) => artist.name.toLowerCase().includes(needle)) : artists
    return [...pool].sort((a, b) => b.trackCount - a.trackCount || a.name.localeCompare(b.name))
  }, [query])

  return (
    <div className="page artists-page">
      <header className="page-head">
        <span className="section-kicker">The roster</span>
        <h1>Artists</h1>
        <p>
          Every artist credited on a JMS Records release — {artists.length} names, sorted by catalogue size. Open a
          profile to see everything they have put out with the label, including appearances as a featured artist.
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
                  {formatCount(artist.views)} plays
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
