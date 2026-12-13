import { Link } from 'react-router-dom'
import { data } from '../lib/data'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <img src={data.channel.logo} alt="" className="brand-logo" />
            <span className="brand-text">
              <strong>JMS</strong>
              <span>Records</span>
            </span>
          </Link>
          <p>{data.channel.tagline} Free-to-use electronic music for the creator community since 2022.</p>
          <a className="footer-yt" href={data.channel.url} target="_blank" rel="noreferrer">
            {data.channel.handle}
          </a>
        </div>

        <nav className="footer-col" aria-label="Music">
          <h4>Music</h4>
          <Link to="/music">All releases</Link>
          <Link to="/music?sort=newest">Newest first</Link>
          <Link to="/music?sort=popular">Most viewed</Link>
          <Link to="/albums">Albums</Link>
          <Link to="/artists">Artists</Link>
        </nav>

        <nav className="footer-col" aria-label="Label">
          <h4>Label</h4>
          <Link to="/about">About JMS</Link>
          <Link to="/team">Our team</Link>
          <Link to="/collabs">Label collabs</Link>
          <Link to="/licensing">Licensing &amp; credit</Link>
          <a href={data.channel.url} target="_blank" rel="noreferrer">
            YouTube channel
          </a>
          <Link to="/search?q=">Search</Link>
        </nav>

        <div className="footer-col footer-stats">
          <h4>Catalogue</h4>
          <p>
            <strong>{data.stats.tracks}</strong> releases
          </p>
          <p>
            <strong>{data.stats.artists}</strong> artists
          </p>
          <p>
            <strong>{data.stats.genres}</strong> genres
          </p>
          <p>
            <strong>{data.stats.partners}</strong> label partners
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} JMS Records. All music belongs to the featured artists.</span>
        <span className="footer-fine">
          Streaming links point to each track&apos;s official store pages. Catalogue synced {data.generated}.
        </span>
      </div>
    </footer>
  )
}
