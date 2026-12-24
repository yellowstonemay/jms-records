import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { findArtist, getTrack, relatedTracks } from '../lib/data'
import { formatDate, formatDuration, formatViews } from '../lib/format'
import { Cover } from '../components/Cover'
import { PlayButton, PlayBadge } from '../components/PlayBadge'
import { PlatformLinks, platformList } from '../components/PlatformLinks'
import { DownloadLink } from '../components/DownloadLink'
import { TrackCard } from '../components/TrackCard'
import { ArrowIcon, CheckIcon, CopyIcon, LinkIcon, YouTubeIcon } from '../components/Icons'
import { NotFoundPage } from './NotFound'
import { useTitle } from '../lib/useTitle'

export function TrackPage() {
  const { slug = '' } = useParams()
  const track = getTrack(slug)
  const [copied, setCopied] = useState<'link' | 'credit' | null>(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    setCopied(null)
    setExpanded(false)
  }, [slug])

  useTitle(track ? `${track.title} ? ${track.artistLabel}` : 'Track not found')
  const related = useMemo(() => (track ? relatedTracks(track, 6) : []), [track])
  const directLinks = track ? platformList(track).filter((platform) => platform.kind === 'direct').length : 0

  if (!track) return <NotFoundPage />

  const copy = async (kind: 'link' | 'credit', value: string) => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const area = document.createElement('textarea')
      area.value = value
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      document.body.removeChild(area)
    }
    setCopied(kind)
    window.setTimeout(() => setCopied(null), 2000)
  }

  const linkFor = (name: string) => findArtist(name)

  const artistLinks = track.artists
    .map((name) => ({ name, artist: linkFor(name) }))
    .filter((entry) => entry.artist)

  const remixerLinks = track.remixers
    .map((name) => ({ name, artist: linkFor(name) }))
    .filter((entry) => entry.artist)

  const featureLinks = track.features.map((name) => ({ name, artist: linkFor(name) }))

  const genreHref = track.genreSlugs.length ? `/music?genre=${track.genreSlugs[0]}` : '/music'
  const primaryGenre = track.genres[0] ?? ''
  const queue = [track, ...related]
  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
  const year = track.published ? track.published.slice(0, 4) : ''

  return (
    <div className="page track-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/music">Music</Link>
        <span>/</span>
        <Link to={genreHref}>{primaryGenre || 'Archive'}</Link>
        <span>/</span>
        <span className="current">{track.title}</span>
      </nav>

      <div className="track-hero">
        <div className="track-art">
          <Cover track={track} className="track-art-img" />
          <div className="track-art-glow" aria-hidden />
        </div>

        <div className="track-info">
          <div className="tag-row">
            <span className="chip chip-accent">{track.release}</span>
            {track.genres.map((genre, index) => (
              <Link key={genre} to={`/music?genre=${track.genreSlugs[index]}`} className="chip chip-soft">
                {genre}
              </Link>
            ))}
            {year ? <span className="chip chip-ghost">{year}</span> : null}
          </div>

          <h1>{track.title}</h1>

          <p className="track-byline">
            {artistLinks.length
              ? artistLinks.map((entry, index) => (
                  <span key={entry.name}>
                    <Link to={`/artists/${entry.artist!.slug}`}>{entry.name}</Link>
                    {index < artistLinks.length - 1 ? ', ' : ''}
                  </span>
                ))
              : track.artistLabel}
            {featureLinks.length ? (
              <span className="feature">
                {' feat. '}
                {featureLinks.map((entry, index) => (
                  <span key={entry.name}>
                    {entry.artist ? <Link to={`/artists/${entry.artist.slug}`}>{entry.name}</Link> : entry.name}
                    {index < featureLinks.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </span>
            ) : null}
          </p>

          {remixerLinks.length ? (
            <p className="track-remix">
              {track.remixKind ?? 'Remix'} by{' '}
              {remixerLinks.map((entry, index) => (
                <span key={entry.name}>
                  <Link to={`/artists/${entry.artist!.slug}`}>{entry.name}</Link>
                  {index < remixerLinks.length - 1 ? ', ' : ''}
                </span>
              ))}
            </p>
          ) : null}

          <p className="track-stats">
            {formatViews(track.views)} <span className="sep">·</span> {formatDate(track.published)}{' '}
            <span className="sep">·</span> {formatDuration(track.duration)}{' '}
            <span className="sep">·</span> {directLinks} store {directLinks === 1 ? 'link' : 'links'}
          </p>

          {track.bpm || track.key ? (
            <dl className="track-specs">
              {track.bpm ? (
                <div className="track-spec">
                  <dt>BPM</dt>
                  <dd>{track.bpm}</dd>
                </div>
              ) : null}
              {track.key ? (
                <div className="track-spec">
                  <dt>Key</dt>
                  <dd>{track.key}</dd>
                </div>
              ) : null}
              {track.wiki ? (
                <a className="track-spec-source" href={track.wiki} target="_blank" rel="noreferrer">
                  via JMS Wiki
                </a>
              ) : null}
            </dl>
          ) : null}

          <div className="track-actions">
            <PlayButton track={track} queue={queue} />
            <DownloadLink track={track} className="btn btn-ghost" label="Download MP3" />
            <button type="button" className="btn btn-ghost" onClick={() => copy('link', shareUrl)}>
              {copied === 'link' ? <CheckIcon size={15} /> : <LinkIcon size={15} />}
              {copied === 'link' ? 'Link copied' : 'Copy link'}
            </button>
            <a className="btn btn-ghost" href={track.links.youtube} target="_blank" rel="noreferrer">
              <YouTubeIcon size={16} />
              Watch on YouTube
            </a>
          </div>

          <div className="player-note">
            <span className="pulse" />
            Plays in the player bar at the bottom — press play and keep browsing.
          </div>
        </div>

        <aside className="track-listen">
          <div className="track-listen-head">
            <h2>Listen on</h2>
            <span>
              {directLinks} {directLinks === 1 ? 'platform' : 'platforms'}
            </span>
          </div>
          <PlatformLinks track={track} />
          <p className="listen-note">
            Where a store link is missing we point you at that store&apos;s search for the track. Some JMS uploads
            were never distributed — the YouTube release is always the source of truth.
          </p>
        </aside>
      </div>

      <div className="track-lower">
        <section className="panel">
          <div className="panel-head">
            <h3>Credit this track</h3>
            <button type="button" className="btn btn-small" onClick={() => copy('credit', track.credit)}>
              {copied === 'credit' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied === 'credit' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="panel-sub">Paste this into your video or stream description.</p>
          <pre className="credit-block">{track.credit}</pre>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h3>Release notes</h3>
            <a className="link-arrow" href={track.links.youtube} target="_blank" rel="noreferrer">
              Open on YouTube <ArrowIcon size={13} />
            </a>
          </div>
          {track.description ? (
            <>
              <pre className={`description-block ${expanded ? 'is-expanded' : ''}`}>{track.description}</pre>
              <button type="button" className="link-clear" onClick={() => setExpanded((value) => !value)}>
                {expanded ? 'Show less' : 'Show more'}
              </button>
            </>
          ) : (
            <p className="panel-sub">
              This upload predates the release-note format. The track is available on YouTube via the link above.
            </p>
          )}
        </section>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-kicker">Keep listening</span>
              <h2>More like this</h2>
            </div>
            <Link to={genreHref} className="link-arrow">
              More {primaryGenre || 'music'} <ArrowIcon size={14} />
            </Link>
          </div>
          <div className="track-grid">
            {related.map((item) => (
              <TrackCard key={item.id} track={item} queue={queue} />
            ))}
          </div>
        </section>
      )}

      <div className="track-foot">
        <Link to="/music" className="link-arrow">
          <ArrowIcon size={14} /> Back to all music
        </Link>
        {artistLinks[0] ? (
          <Link to={`/artists/${artistLinks[0].artist!.slug}`} className="link-arrow">
            More from {artistLinks[0].name} <ArrowIcon size={14} />
          </Link>
        ) : null}
        <PlayBadge track={track} queue={queue} />
      </div>
    </div>
  )
}
