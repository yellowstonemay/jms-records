import { Link } from 'react-router-dom'
import type { Track } from '../types'
import { formatDuration, formatCount, formatDate } from '../lib/format'
import { Cover } from './Cover'
import { PlayBadge, PlayingIndicator } from './PlayBadge'
import { DownloadLink } from './DownloadLink'
import { usePlayer } from '../player/PlayerProvider'
import { AppleIcon, ArrowIcon, SpotifyIcon, YouTubeIcon } from './Icons'

type Props = {
  track: Track
  index: number
  queue: Track[]
}

export function TrackRow({ track, index, queue }: Props) {
  const { current } = usePlayer()
  const isCurrent = current?.id === track.id

  return (
    <li className={`track-row ${isCurrent ? 'is-current' : ''}`}>
      <div className="cell-play">
        <PlayBadge track={track} queue={queue} className="row-badge" />
        <span className="row-index">
          {isCurrent ? <PlayingIndicator track={track} /> : String(index + 1).padStart(2, '0')}
        </span>
      </div>

      <Link to={`/track/${track.slug}`} className="cell-track">
        <Cover track={track} className="row-cover" />
        <span className="row-text">
          <span className="row-title">{track.title}</span>
          <span className="row-artist">
            {track.artistLabel}
            {track.features.length ? ` · feat. ${track.features.join(', ')}` : ''}
            {track.remixers.length ? ` · ${track.remixKind ?? 'Remix'} by ${track.remixers.join(', ')}` : ''}
          </span>
        </span>
      </Link>

      <div className="cell-genre">
        {track.genres.length ? (
          track.genres.map((genre, index) => (
            <Link key={genre} to={`/music?genre=${track.genreSlugs[index]}`} className="chip chip-soft">
              {genre}
            </Link>
          ))
        ) : (
          <span className="chip chip-ghost">Archive</span>
        )}
      </div>

      <div className="cell-bpm">{track.bpm ?? ''}</div>
      <div className="cell-key">{track.key ?? ''}</div>
      <div className="cell-time">{formatDuration(track.duration)}</div>
      <div className="cell-views">{formatCount(track.views)}</div>
      <div className="cell-date">{formatDate(track.published)}</div>

      <div className="cell-links">
        <DownloadLink track={track} className="store-dot" compact />
        {track.links.spotify ? (
          <a href={track.links.spotify} target="_blank" rel="noreferrer" className="store-dot" aria-label={`${track.title} on Spotify`}>
            <SpotifyIcon size={15} />
          </a>
        ) : null}
        {track.links.appleMusic ? (
          <a href={track.links.appleMusic} target="_blank" rel="noreferrer" className="store-dot" aria-label={`${track.title} on Apple Music`}>
            <AppleIcon size={15} />
          </a>
        ) : null}
        <a href={track.links.youtube} target="_blank" rel="noreferrer" className="store-dot" aria-label={`${track.title} on YouTube`}>
          <YouTubeIcon size={15} />
        </a>
        <Link to={`/track/${track.slug}`} className="store-dot muted" aria-label={`Open ${track.title}`}>
          <ArrowIcon size={14} />
        </Link>
      </div>
    </li>
  )
}
