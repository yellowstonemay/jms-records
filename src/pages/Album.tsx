import { Link, useParams } from 'react-router-dom'
import { findArtist, getAlbum, tracksByAlbum, tracksByRound } from '../lib/data'
import { formatDate, formatMonth, formatViews } from '../lib/format'
import { ArrowIcon } from '../components/Icons'
import { PlayButton } from '../components/PlayBadge'
import { TrackRow } from '../components/TrackRow'
import { NotFoundPage } from './NotFound'
import { useTitle } from '../lib/useTitle'
import type { Track } from '../types'

export function AlbumPage() {
  const { slug = '' } = useParams()
  const album = getAlbum(slug)
  const tracks = album ? tracksByAlbum(album) : []
  const rounds = (album?.rounds ?? []).map((round) => ({ round, tracks: tracksByRound(round) }))

  useTitle(album ? album.title : 'Album not found')

  if (!album) return <NotFoundPage />

  const trackTable = (list: Track[]) => (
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
        {list.map((track, index) => (
          <TrackRow key={track.id} track={track} index={index} queue={list} />
        ))}
      </ul>
    </div>
  )

  return (
    <div className="page album-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/albums">Albums</Link>
        <span>/</span>
        <span className="current">{album.title}</span>
      </nav>

      <header className="album-hero">
        <div className="album-hero-art">
          <img src={album.cover} alt={`${album.title} cover art`} />
        </div>
        <div className="album-hero-text">
          <span className="section-kicker">{album.featured ? 'JMS event' : 'JMS collection'}</span>
          <h1>{album.title}</h1>
          <p className="album-hero-blurb">{album.blurb}</p>
          <p className="album-hero-stats">
            {album.count} {album.count === 1 ? 'release' : 'releases'} <span className="sep">·</span>{' '}
            {formatViews(album.views)} <span className="sep">·</span>{' '}
            {formatMonth(album.first) === formatMonth(album.last)
              ? formatMonth(album.first)
              : `${formatMonth(album.first)} – ${formatMonth(album.last)}`}
          </p>

          <div className="album-actions">
            <PlayButton track={tracks[0]} queue={tracks} label="Play album" />
            {album.playlist ? (
              <a className="btn btn-ghost" href={album.playlist} target="_blank" rel="noreferrer">
                YouTube playlist <ArrowIcon size={14} />
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {album.artists.length ? (
        <section className="section album-credits">
          <div className="section-head">
            <div>
              <span className="section-kicker">Who is on it</span>
              <h2>
                {album.artists.length} {album.artists.length === 1 ? 'artist' : 'artists'}
              </h2>
            </div>
            <Link to="/artists" className="link-arrow">
              The roster <ArrowIcon size={14} />
            </Link>
          </div>
          <div className="chip-row static">
            {album.artists.map((name) => {
              const artist = findArtist(name)
              return artist ? (
                <Link key={name} to={`/artists/${artist.slug}`} className="chip chip-soft">
                  {name}
                </Link>
              ) : (
                <span key={name} className="chip chip-soft">
                  {name}
                </span>
              )
            })}
          </div>
        </section>
      ) : null}

      {rounds.length ? (
        rounds.map(({ round, tracks: roundTracks }) => (
          <section key={round.number} className="section album-round">
            <div className="section-head">
              <div>
                <span className="section-kicker">{album.title}</span>
                <h2>{round.label}</h2>
              </div>
              <span className="section-note">
                {roundTracks.length} {roundTracks.length === 1 ? 'release' : 'releases'} ·{' '}
                {formatViews(roundTracks.reduce((sum, track) => sum + track.views, 0))}
              </span>
            </div>
            {trackTable(roundTracks)}
          </section>
        ))
      ) : (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-kicker">Tracklist</span>
              <h2>Every release</h2>
            </div>
            {tracks.length ? (
              <span className="section-note">
                {formatDate(album.first)} – {formatDate(album.last)}
              </span>
            ) : null}
          </div>
          {trackTable(tracks)}
        </section>
      )}

      {rounds.length && tracks.length > rounds.reduce((sum, r) => sum + r.tracks.length, 0) ? (
        <section className="section album-round">
          <div className="section-head">
            <div>
              <span className="section-kicker">Also in this collection</span>
              <h2>Unassigned releases</h2>
            </div>
          </div>
          {trackTable(
            tracks.filter((track) => !rounds.some((r) => r.tracks.some((t) => t.id === track.id))),
          )}
        </section>
      ) : null}

      <div className="collab-foot">
        <Link to="/albums" className="link-arrow">
          All albums <ArrowIcon size={14} />
        </Link>
        <Link to="/music" className="link-arrow">
          Every release <ArrowIcon size={14} />
        </Link>
      </div>
    </div>
  )
}
