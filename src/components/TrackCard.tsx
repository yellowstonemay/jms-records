import { Link } from 'react-router-dom'
import type { Track } from '../types'
import { formatDate, formatViews } from '../lib/format'
import { Cover } from './Cover'
import { PlayBadge } from './PlayBadge'

export function TrackCard({ track, queue }: { track: Track; queue: Track[] }) {
  return (
    <article className="track-card">
      <div className="card-art">
        <Link to={`/track/${track.slug}`} aria-label={`${track.title} by ${track.artistLabel}`}>
          <Cover track={track} className="card-cover" />
        </Link>
        <PlayBadge track={track} queue={queue} className="card-badge" />
        {track.genres.length ? <span className="card-chip">{track.genres[0]}</span> : null}
      </div>
      <div className="card-body">
        <Link to={`/track/${track.slug}`} className="card-title">
          {track.title}
        </Link>
        <span className="card-artist">{track.artistLabel}</span>
        <span className="card-meta">
          {formatViews(track.views)} · {formatDate(track.published)}
        </span>
      </div>
    </article>
  )
}
