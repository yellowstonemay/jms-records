import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { collabTracks, data, partners, tracksByPartner } from '../lib/data'
import { formatCount, partnerMonogram } from '../lib/format'
import { ArrowIcon } from '../components/Icons'
import { TrackRow } from '../components/TrackRow'
import { useTitle } from '../lib/useTitle'

export function CollabsPage() {
  useTitle('Label collabs')
  const { hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <div className="page collabs-page">
      <header className="page-head">
        <span className="section-kicker">Together with</span>
        <h1>Label collabs</h1>
        <p>
          Some JMS releases are put out together with another label. {collabTracks.length} tracks so far, across{' '}
          {partners.length} partner labels — every one of them free to use under the same licence as the rest of the
          catalogue.
        </p>
      </header>

      {partners.length ? (
        <>
          <div className="partner-grid">
            {partners.map((partner) => (
              <Link key={partner.slug} to={`/collabs#${partner.slug}`} className="partner-card">
                <span className={`partner-mark ${partner.avatar ? 'is-photo' : ''}`} aria-hidden>
                  {partner.avatar ? (
                    <img src={partner.avatar} alt="" loading="lazy" />
                  ) : (
                    partnerMonogram(partner.name)
                  )}
                </span>
                <span className="partner-card-text">
                  <strong>{partner.name}</strong>
                  <span className="partner-card-meta">
                    {partner.count} {partner.count === 1 ? 'release' : 'releases'} · {formatCount(partner.views)} plays
                  </span>
                  {partner.genres.length ? (
                    <span className="partner-card-genres">{partner.genres.slice(0, 2).join(' · ')}</span>
                  ) : null}
                </span>
                <ArrowIcon size={15} />
              </Link>
            ))}
          </div>

          {partners.map((partner) => {
            const releases = tracksByPartner(partner)
            return (
              <section key={partner.slug} id={partner.slug} className="collab-section">
                <div className="section-head">
                  <div>
                    <span className="section-kicker">
                      {partner.count} {partner.count === 1 ? 'release' : 'releases'} with JMS
                    </span>
                    <h2>{partner.name}</h2>
                  </div>
                  {partner.channelUrl ? (
                    <a href={partner.channelUrl} target="_blank" rel="noreferrer" className="link-arrow">
                      {partner.handle} <ArrowIcon size={14} />
                    </a>
                  ) : null}
                </div>
                <div className="track-table">
                  <div className="track-table-head" aria-hidden>
                    <span>Play</span>
                    <span>Track</span>
                    <span>Genre</span>
                    <span>BPM</span>
                    <span>Key</span>
                    <span>Length</span>
                    <span>Plays</span>
                    <span>Released</span>
                    <span>Links</span>
                  </div>
                  <ul className="track-list">
                    {releases.map((track, index) => (
                      <TrackRow key={track.id} track={track} index={index} queue={releases} />
                    ))}
                  </ul>
                </div>
              </section>
            )
          })}
        </>
      ) : (
        <div className="empty-state">
          <h3>No label collabs yet</h3>
          <p>Co-releases show up here as soon as an upload is tagged with a partner label.</p>
          <Link to="/music" className="btn btn-ghost">
            Browse all music
          </Link>
        </div>
      )}

      <div className="collab-foot">
        <Link to="/music" className="link-arrow">
          All {data.stats.tracks} releases <ArrowIcon size={14} />
        </Link>
        <Link to="/artists" className="link-arrow">
          The roster <ArrowIcon size={14} />
        </Link>
      </div>
    </div>
  )
}
