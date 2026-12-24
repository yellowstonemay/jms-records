import type { FormEvent } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { artistImage, data } from '../lib/data'
import { searchEverything } from '../lib/search'
import { SearchIcon, ArrowIcon, MenuIcon, CloseIcon } from './Icons'
import { PlayBadge } from './PlayBadge'

const NAV = [
  { to: '/music', label: 'Music' },
  { to: '/albums', label: 'Albums' },
  { to: '/artists', label: 'Artists' },
  { to: '/collabs', label: 'Collabs' },
  { to: '/licensing', label: 'Licensing' },
  { to: '/about', label: 'About' },
  { to: '/team', label: 'Team' },
]

export function Header() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [focused, setFocused] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const results = useMemo(() => (query.trim().length > 0 ? searchEverything(query) : { tracks: [], artists: [] }), [query])
  const hasResults = results.tracks.length > 0 || results.artists.length > 0

  useEffect(() => {
    setOpen(false)
    setMenuOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = target && ['INPUT', 'TEXTAREA'].includes(target.tagName)
      if (event.key === '/' && !typing) {
        event.preventDefault()
        inputRef.current?.focus()
      }
      if (event.key === 'Escape') {
        setOpen(false)
        inputRef.current?.blur()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    if (!value) return
    setOpen(false)
    navigate(`/search?q=${encodeURIComponent(value)}`)
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="JMS Records home">
          <img src={data.channel.logo} alt="" className="brand-logo" />
          <span className="brand-text">
            <strong>JMS</strong>
            <span>Records</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Primary">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-right">
          <div className="search-wrap" ref={wrapRef}>
            <form className={`search-field ${focused ? 'is-focused' : ''}`} onSubmit={submit} role="search">
              <SearchIcon size={16} />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setOpen(true)
                }}
                onFocus={() => {
                  setFocused(true)
                  if (query) setOpen(true)
                }}
                onBlur={() => setFocused(false)}
                placeholder="Search tracks, artists, genres"
                aria-label="Search tracks, artists and genres"
                autoComplete="off"
              />
              <kbd>/</kbd>
            </form>

            {open && query.trim() && (
              <div className="search-dropdown">
                {hasResults ? (
                  <>
                    {results.tracks.slice(0, 5).map(({ track }) => (
                      <Link key={track.id} to={`/track/${track.slug}`} className="search-hit">
                        <div className="search-hit-cover">
                          <img src={track.cover} alt="" loading="lazy" />
                          <PlayBadge track={track} className="mini-badge" />
                        </div>
                        <div className="search-hit-text">
                          <span className="search-hit-title">{track.title}</span>
                          <span className="search-hit-sub">
                            {track.artistLabel}
                            {track.genres.length ? ` · ${track.genres.join(' / ')}` : ''}
                          </span>
                        </div>
                      </Link>
                    ))}
                    {results.artists.slice(0, 2).map((artist) => (
                      <Link key={artist.slug} to={`/artists/${artist.slug}`} className="search-hit">
                        <div className="search-hit-cover round">
                          <img src={artistImage(artist)} alt="" loading="lazy" />
                        </div>
                        <div className="search-hit-text">
                          <span className="search-hit-title">{artist.name}</span>
                          <span className="search-hit-sub">Artist · {artist.trackCount} tracks</span>
                        </div>
                      </Link>
                    ))}
                    <button type="button" className="search-all" onClick={submit}>
                      See all results
                      <ArrowIcon size={14} />
                    </button>
                  </>
                ) : (
                  <div className="search-empty">No matches for “{query}”. Try a genre like “dubstep”.</div>
                )}
              </div>
            )}
          </div>

          <a className="btn btn-primary header-cta" href={data.channel.url} target="_blank" rel="noreferrer">
            Subscribe
          </a>

          <Link to="/search" className="icon-btn search-mobile" aria-label="Search">
            <SearchIcon size={18} />
          </Link>

          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-nav">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className="mobile-nav-link">
              {item.label}
            </NavLink>
          ))}
          <a className="mobile-nav-link accent" href={data.channel.url} target="_blank" rel="noreferrer">
            Subscribe on YouTube
          </a>
        </div>
      )}
    </header>
  )
}
