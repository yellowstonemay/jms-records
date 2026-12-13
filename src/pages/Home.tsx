import type { FormEvent } from 'react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { data, featuredArtists, latestTracks, topGenres, artistImage, partners, albums } from '../lib/data'
import { formatCount, formatDate, formatMonth, formatViews, partnerMonogram } from '../lib/format'
import { Starfield } from '../components/Starfield'
import { TrackCard } from '../components/TrackCard'
import { ScrollRow } from '../components/ScrollRow'
import { Cover } from '../components/Cover'
import { PlayBadge } from '../components/PlayBadge'
import { ArrowIcon, SearchIcon, SpotifyIcon, AppleIcon, YouTubeIcon, DiscordIcon } from '../components/Icons'

export function HomePage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const heroTrack = latestTracks[0]
  const queue = useMemo(() => latestTracks, [])
  // the label's featured collection first, then the newest albums
  const featuredAlbums = useMemo(() => {
    const picked = [...albums].sort((a, b) => Number(b.featured) - Number(a.featured))
    return picked.slice(0, 4)
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/music')
  }

  return (
    <div className="home">
      <section className="hero">
        <Starfield />
        <div className="hero-glow hero-glow-a" aria-hidden />
        <div className="hero-glow hero-glow-b" aria-hidden />
        <div className="hero-orbit hero-orbit-1" aria-hidden />
        <div className="hero-orbit hero-orbit-2" aria-hidden />
        <div className="hero-orbit hero-orbit-3" aria-hidden />

        <div className="hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="dot" />
              Free-to-use electronic music
            </span>
            <h1>
              For The People
              <br />
              <span className="grad-text">By The People</span>
            </h1>
            <p className="hero-sub">
              Your opportunity to be heard. We upload. You get noticed. Every release on JMS gives artists the chance
              to have their masterpieces be seen by the world.
            </p>

            <form className="hero-search" onSubmit={submit} role="search">
              <SearchIcon size={18} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try “melodic dubstep”, “RedGalaxy5”, “progressive house”…"
                aria-label="Search the catalogue"
              />
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </form>

            {heroTrack ? (
              <p className="hero-hint">
                <span className="asterisk">*</span>
                <Link to={`/track/${heroTrack.slug}`}>
                  <strong>{heroTrack.title}</strong>
                </Link>{' '}
                by {heroTrack.artistLabel} — newest release, {formatDate(heroTrack.published)}
              </p>
            ) : null}

            <div className="hero-tiles">
              <Link to="/music" className="hero-tile">
                <span className="tile-kicker">Listen</span>
                <strong>Free Music</strong>
                <span className="tile-meta">{data.stats.tracks} releases</span>
              </Link>
              <Link to="/music?sort=newest" className="hero-tile">
                <span className="tile-kicker">Fresh</span>
                <strong>New Releases</strong>
                <span className="tile-meta">Updated weekly</span>
              </Link>
              <Link to="/artists" className="hero-tile">
                <span className="tile-kicker">Roster</span>
                <strong>Label Artists</strong>
                <span className="tile-meta">{data.stats.artists} names</span>
              </Link>
              <Link to="/licensing" className="hero-tile">
                <span className="tile-kicker">Use it</span>
                <strong>Licensing</strong>
                <span className="tile-meta">Credit &amp; go</span>
              </Link>
            </div>
          </div>

          <aside className="hero-cards" aria-label="Label highlights">
            <div className="float-card">
              <span className="float-mark">
                <YouTubeIcon size={18} />
              </span>
              <div>
                <strong>Copyright-free music</strong>
                <p>Safe for YouTube, Twitch &amp; TikTok. Just paste the credit line we give you.</p>
              </div>
            </div>

            {heroTrack ? (
              <div className="float-card glass float-release">
                <Cover track={heroTrack} className="float-cover" />
                <div className="float-release-text">
                  <span className="chip chip-accent">New release</span>
                  <Link to={`/track/${heroTrack.slug}`} className="float-title">
                    {heroTrack.title}
                  </Link>
                  <span className="float-artist">{heroTrack.artistLabel}</span>
                </div>
                <PlayBadge track={heroTrack} queue={queue} className="card-badge static" />
              </div>
            ) : null}

            <div className="float-card glass float-stores">
              <span className="store-pill">
                <SpotifyIcon size={14} /> Spotify
              </span>
              <span className="store-pill">
                <AppleIcon size={14} /> Apple Music
              </span>
              <span className="store-pill">
                <YouTubeIcon size={14} /> YouTube
              </span>
              <p>Every track links straight out to the stores.</p>
            </div>

            <div className="float-links">
              <Link to="/licensing" className="float-card link-card">
                <span>
                  <strong>Are you a creator?</strong>
                  <p>Get the credit line for your video.</p>
                </span>
                <ArrowIcon size={16} />
              </Link>
              <a href={data.channel.demoForm} target="_blank" rel="noreferrer" className="float-card link-card">
                <span>
                  <strong>Are you an artist?</strong>
                  <p>Send a demo through our form.</p>
                </span>
                <ArrowIcon size={16} />
              </a>
              <a href={data.channel.discord} target="_blank" rel="noreferrer" className="float-card link-card discord-card">
                <span className="discord-mark">
                  <DiscordIcon size={17} />
                </span>
                <span className="discord-text">
                  <strong>Join our Discord</strong>
                  <p>Hang out with the artists and other creators.</p>
                </span>
                <ArrowIcon size={16} />
              </a>
              <a href={data.channel.wiki} target="_blank" rel="noreferrer" className="float-card link-card wide-card">
                <span>
                  <strong>Browse the JMS Wiki</strong>
                  <p>Release pages, keys, BPM and label history.</p>
                </span>
                <ArrowIcon size={16} />
              </a>
              <a href={data.channel.upcoming} target="_blank" rel="noreferrer" className="float-card link-card wide-card">
                <span>
                  <strong>Upcoming releases</strong>
                  <p>Preview what's dropping next on JMS.</p>
                </span>
                <ArrowIcon size={16} />
              </a>
            </div>
          </aside>
        </div>

        <div className="hero-stats">
          <div>
            <strong>{data.stats.tracks}</strong>
            <span>releases</span>
          </div>
          <div>
            <strong>{data.stats.artists}</strong>
            <span>artists</span>
          </div>
          <div>
            <strong>{formatCount(data.stats.views)}</strong>
            <span>channel views</span>
          </div>
          <div>
            <strong>{data.stats.genres}</strong>
            <span>genres</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="section-kicker">Fresh drops</span>
            <h2>Latest releases</h2>
          </div>
          <Link to="/music" className="link-arrow">
            View all {data.stats.tracks} <ArrowIcon size={14} />
          </Link>
        </div>
        <div className="track-grid">
          {latestTracks.slice(0, 10).map((track) => (
            <TrackCard key={track.id} track={track} queue={latestTracks} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="section-kicker">Find your sound</span>
            <h2>Browse by genre</h2>
          </div>
          <Link to="/music" className="link-arrow">
            All genres <ArrowIcon size={14} />
          </Link>
        </div>
        <div className="genre-grid">
          {topGenres.map((genre) => (
            <Link key={genre.slug} to={`/music?genre=${genre.slug}`} className="genre-card">
              <span className="genre-name">{genre.name}</span>
              <span className="genre-count">{genre.count} tracks</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="section-kicker">The roster</span>
            <h2>Artists on the label</h2>
          </div>
          <Link to="/artists" className="link-arrow">
            All {data.stats.artists} artists <ArrowIcon size={14} />
          </Link>
        </div>
        <ScrollRow trackClassName="artist-strip" label="artists">
          {featuredArtists.map((artist) => (
            <Link key={artist.slug} to={`/artists/${artist.slug}`} className="artist-mini">
              <span className={`artist-mini-art ${artist.avatar ? 'is-photo' : ''}`}>
                <img src={artistImage(artist)} alt="" loading="lazy" />
              </span>
              <span className="artist-mini-text">
                <strong>{artist.name}</strong>
                <span>
                  {artist.trackCount} {artist.trackCount === 1 ? 'track' : 'tracks'} · {formatViews(artist.views)}
                </span>
              </span>
            </Link>
          ))}
        </ScrollRow>
      </section>

      {featuredAlbums.length ? (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-kicker">Now showing</span>
              <h2>Albums &amp; events</h2>
            </div>
            <Link to="/albums" className="link-arrow">
              All {albums.length} collections <ArrowIcon size={14} />
            </Link>
          </div>
          <div className="album-grid album-grid-home">
            {featuredAlbums.map((album) => (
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
      ) : null}

      {partners.length ? (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="section-kicker">Together with</span>
              <h2>Label collabs</h2>
            </div>
            <Link to="/collabs" className="link-arrow">
              All {partners.length} labels <ArrowIcon size={14} />
            </Link>
          </div>
          <div className="partner-grid partner-grid-home">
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
                    {partner.count} {partner.count === 1 ? 'release' : 'releases'}
                  </span>
                </span>
                <ArrowIcon size={14} />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="band">
        <div className="band-inner">
          <div className="band-copy">
            <span className="section-kicker">Built for creators</span>
            <h2>Use it. Credit it. Post it.</h2>
            <p>
              JMS Records artists release free-to-use music for the creator community. No fees, no sign-up — paste
              the credit line from any track page into your description and you are good to go.
            </p>
            <div className="band-actions">
              <Link to="/licensing" className="btn btn-primary">
                How to credit a track
              </Link>
              <a href={data.channel.url} target="_blank" rel="noreferrer" className="btn btn-ghost">
                Subscribe on YouTube
              </a>
            </div>
          </div>
          <div className="band-points">
            <div className="band-point">
              <span>01</span>
              <div>
                <strong>Free music</strong>
                <p>Free for videos, streams and edits. Always.</p>
              </div>
            </div>
            <div className="band-point">
              <span>02</span>
              <div>
                <strong>One credit line</strong>
                <p>Copy the exact track credit from the release page.</p>
              </div>
            </div>
            <div className="band-point">
              <span>03</span>
              <div>
                <strong>Every platform</strong>
                <p>Follow each release to Spotify, Apple Music and YouTube.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <p className="site-credit">Website made by AIM</p>
    </div>
  )
}
