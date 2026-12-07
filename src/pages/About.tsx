import { Link } from 'react-router-dom'
import { data, featuredArtists, genres, latestTracks } from '../lib/data'
import { formatCount } from '../lib/format'
import { ArrowIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'

export function AboutPage() {
  useTitle('About')
  return (
    <div className="page prose-page">
      <header className="page-head">
        <span className="section-kicker">About</span>
        <h1>We Upload. You get heard.</h1>
        <p>
          JMS Records is a small record label founded in 2022, providing free-to-use music to the content creator
          community. Our artists stay in the spotlight — you get a soundtrack that will not cost you a licence fee.
        </p>
      </header>

      <section className="about-stats">
        <div>
          <strong>{data.stats.tracks}</strong>
          <span>releases</span>
        </div>
        <div>
          <strong>{data.stats.artists}</strong>
          <span>artists</span>
        </div>
        <div>
          <strong>{data.stats.genres}</strong>
          <span>genres</span>
        </div>
        <div>
          <strong>{formatCount(data.stats.views)}</strong>
          <span>views on YouTube</span>
        </div>
      </section>

      <section className="prose">
        <h2>What the label does</h2>
        <p>
          We upload electronic music — from bass house and drum &amp; bass to phonk, synthwave and hardstyle-adjacent
          sounds — and publish it for creators to use for free. Every upload carries the same promise: no fee, no
          sign-up, just credit the track.
        </p>
        <p>
          Artists keep their own identities: each release links back to the artist&apos;s streaming profiles and every
          artist on the label has a profile page here with their full discography.
        </p>

        <h2>How this site is built</h2>
        <ul className="bullets">
          <li>
            The catalogue is synced from the{' '}
            <a href={data.channel.url} target="_blank" rel="noreferrer">
              JMS Records YouTube channel
            </a>{' '}
            — {data.stats.tracks} uploads going back to 2022.
          </li>
          <li>
            Cover art is pulled from the release&apos;s Spotify or Apple Music page when the upload links one, and
            falls back to the YouTube still when it does not.
          </li>
          <li>
            Remixers and featured artists are credited from the title — a track like{' '}
            <em>Awaken (JT11D Remix)</em> credits JT11D alongside RedGalaxy5, and shorthand names share
            the artist&apos;s own page.
          </li>
          <li>
            Artist profile pictures are the artists&apos; own YouTube avatars, pulled from the channel each upload
            tags in its description — {data.stats.artistAvatars} artists have one so far, the rest use their latest
            release art.
          </li>
          <li>
            Each track page collects the streaming links, the credit line and the original release notes in one
            place.
          </li>
        </ul>

        <h2>The artists</h2>
        <p>
          {featuredArtists
            .slice(0, 5)
            .map((artist) => artist.name)
            .join(', ')}{' '}
          and {Math.max(0, data.stats.artists - 5)} more have released through JMS Records across{' '}
          {genres.slice(0, 3).map((genre) => genre.name).join(', ')} and beyond.
        </p>
        <p>JMS accepts all artists, no matter the experience, background, or song style.</p>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="section-kicker">Start here</span>
            <h2>The newest releases</h2>
          </div>
          <Link to="/music" className="link-arrow">
            All music <ArrowIcon size={14} />
          </Link>
        </div>
        <div className="artist-strip">
          {latestTracks.slice(0, 6).map((track) => (
            <Link key={track.id} to={`/track/${track.slug}`} className="artist-mini">
              <span className="artist-mini-art square">
                <img src={track.cover} alt="" loading="lazy" />
              </span>
              <span className="artist-mini-text">
                <strong>{track.title}</strong>
                <span>{track.artistLabel}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="page-cta">
        <div>
          <h2>Want your track on the label?</h2>
          <p>Send us a demo through the JMS Records demo form.</p>
        </div>
        <a href={data.channel.demoForm} target="_blank" rel="noreferrer" className="btn btn-primary">
          Send a demo <ArrowIcon size={15} />
        </a>
      </div>
    </div>
  )
}
