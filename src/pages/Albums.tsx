import { Link } from 'react-router-dom'
import { albums } from '../lib/data'
import { formatMonth, formatViews } from '../lib/format'
import { ArrowIcon, PlayIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'

export function AlbumsPage() {
  useTitle('Albums')

  const featured = albums.filter((album) => album.featured)
  const rest = albums.filter((album) => !album.featured)

  return (
    <div className="page albums-page">
      <header className="page-head">
        <span className="section-kicker">Collections</span>
        <h1>Albums</h1>
        <p>
          Every JMS album, EP and series in one place — {albums.length} collections so far, all free to use under the
          same licence as the rest of the catalogue.
        </p>
      </header>

      {albums.length ? (
        <>
          {featured.map((album) => (
            <section key={album.slug} className="album-feature">
              <div className="album-feature-art">
                <img src={album.cover} alt={`${album.title} cover art`} />
                <span className="album-feature-badge">Featured</span>
              </div>
              <div className="album-feature-text">
                <span className="section-kicker">Event</span>
                <h2>{album.title}</h2>
                <p>{album.blurb}</p>
                <dl className="album-stats">
                  <div>
                    <dt>Releases</dt>
                    <dd>{album.count}</dd>
                  </div>
                  <div>
                    <dt>Artists</dt>
                    <dd>{album.artists.length}</dd>
                  </div>
                  <div>
                    <dt>Views</dt>
                    <dd>{formatViews(album.views)}</dd>
                  </div>
                  <div>
                    <dt>Latest</dt>
                    <dd>{formatMonth(album.last)}</dd>
                  </div>
                </dl>
                <div className="album-actions">
                  <Link to={`/albums/${album.slug}`} className="btn btn-primary">
                    <PlayIcon size={15} />
                    <span>Open the album</span>
                  </Link>
                  {album.playlist ? (
                    <a className="btn btn-ghost" href={album.playlist} target="_blank" rel="noreferrer">
                      YouTube playlist <ArrowIcon size={14} />
                    </a>
                  ) : null}
                </div>
              </div>
            </section>
          ))}

          <section className="section">
            <div className="section-head">
              <div>
                <span className="section-kicker">The back catalogue</span>
                <h2>All collections</h2>
              </div>
              <span className="section-note">{rest.length} albums &amp; series</span>
            </div>
            <div className="album-grid">
              {rest.map((album) => (
                <Link key={album.slug} to={`/albums/${album.slug}`} className="album-card">
                  <span className="album-card-art">
                    <img src={album.cover} alt="" loading="lazy" />
                  </span>
                  <span className="album-card-body">
                    <strong>{album.title}</strong>
                    <span className="album-card-meta">
                      {album.count} {album.count === 1 ? 'release' : 'releases'} · {formatMonth(album.last)}
                    </span>
                    <span className="album-card-genres">{album.genres.slice(0, 2).join(' · ')}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="empty-state">
          <h3>No albums yet</h3>
          <p>Albums and series show up here as soon as a release is tagged with one.</p>
          <Link to="/music" className="btn btn-ghost">
            Browse all music
          </Link>
        </div>
      )}
    </div>
  )
}
