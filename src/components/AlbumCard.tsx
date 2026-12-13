import { Link } from 'react-router-dom'
import type { Album } from '../types'
import { formatMonth, formatViews } from '../lib/format'

export function AlbumCard({ album }: { album: Album }) {
  return (
    <Link to={`/albums/${album.slug}`} className="album-card">
      <span className="album-card-art">
        <img src={album.cover} alt="" loading="lazy" />
      </span>
      <span className="album-card-body">
        <strong>{album.title}</strong>
        <span className="album-card-meta">
          <span>
            {album.count} {album.count === 1 ? 'release' : 'releases'}
          </span>
          <span aria-hidden>·</span>
          <span>{formatMonth(album.last)}</span>
          <span aria-hidden>·</span>
          <span className="album-card-views">{formatViews(album.views)}</span>
        </span>
        <span className="album-card-genres">{album.genres.slice(0, 2).join(' · ')}</span>
      </span>
    </Link>
  )
}
