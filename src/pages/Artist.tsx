import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { artists, getArtist, tracksByArtist, artistImage, artistTenure } from '../lib/data'
import { creditSlug, formatMonth, formatViews } from '../lib/format'
import { TrackRow } from '../components/TrackRow'
import { TrackCard } from '../components/TrackCard'
import { ArrowIcon, YouTubeIcon } from '../components/Icons'
import { NotFoundPage } from './NotFound'
import { useTitle } from '../lib/useTitle'

export function ArtistPage() {
  const { slug = '' } = useParams()
  const artist = getArtist(slug)
  const tracks = useMemo(() => (artist ? tracksByArtist(artist) : []), [artist])

  useTitle(artist ? artist.name : 'Artist not found')

  // shorthand pages used to exist on their own, e.g. /artists/jt11d
  const aliasOwner = artist
    ? undefined
    : artists.find((entry) => entry.aliases?.some((alias) => creditSlug(alias) === slug))

  if (aliasOwner) return <Navigate to={`/artists/${aliasOwner.slug}`} replace />

  if (!artist) return <NotFoundPage />

  const topTracks = [...tracks].sort((a, b) => b.views - a.views).slice(0, 5)
  const genres = Array.from(new Set(tracks.map((track) => track.genre).filter(Boolean)))

  return (
    <div className="page artist-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/artists">Artists</Link>
        <span>/</span>
        <span className="current">{artist.name}</span>
      </nav>

      <header className="artist-hero">
        <div className={`artist-hero-art ${artist.avatar ? 'is-photo' : 'is-art'}`}>
          <img src={artistImage(artist)} alt={`${artist.name} profile picture`} />
        </div>
        <div className="artist-hero-text">
          <span className="section-kicker">JMS Records artist</span>
          <h1>{artist.name}</h1>
          <p className="artist-hero-stats">
            {artist.trackCount} {artist.trackCount === 1 ? 'release' : 'releases'}
            {artist.remixCount ? ` (incl. ${artist.remixCount} ${artist.remixCount === 1 ? 'remix' : 'remixes'})` : ''}
            {artist.featureCount ? ` (incl. ${artist.featureCount} feature${artist.featureCount === 1 ? '' : 's'})` : ''}{' '}
            <span className="sep">·</span> {formatViews(artist.views)} <span className="sep">·</span> on the label since{' '}
            {formatMonth(artistTenure(artist).first)}
          </p>
          {artist.channelUrl ? (
            <a className="artist-channel" href={artist.channelUrl} target="_blank" rel="noreferrer">
              <YouTubeIcon size={16} />
              <span>{artist.handle ?? 'YouTube channel'}</span>
              <ArrowIcon size={13} />
            </a>
          ) : null}
          {artist.aliases.length ? (
            <p className="artist-alias">
              Also credited as {artist.aliases.map((alias) => alias).join(', ')}
            </p>
          ) : null}
          {genres.length ? (
            <div className="chip-row static">
              {genres.map((genre) => (
                <Link key={genre} to={`/music?genre=${genre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="chip chip-soft">
                  {genre}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      {topTracks.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-kicker">Most played</span>
              <h2>Top tracks</h2>
            </div>
          </div>
          <div className="track-grid">
            {topTracks.map((track) => (
              <TrackCard key={track.id} track={track} queue={tracks} />
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <span className="section-kicker">Full discography</span>
            <h2>All releases</h2>
          </div>
          <Link to="/artists" className="link-arrow">
            All artists <ArrowIcon size={14} />
          </Link>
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
          <ul className="track-list">
            {tracks.map((track, index) => (
              <TrackRow key={track.id} track={track} index={index} queue={tracks} />
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
