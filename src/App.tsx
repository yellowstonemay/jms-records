import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { PlayerBar } from './components/PlayerBar'
import { PlayerProvider } from './player/PlayerProvider'
import { HomePage } from './pages/Home'
import { MusicPage } from './pages/Music'
import { TrackPage } from './pages/Track'
import { ArtistsPage } from './pages/Artists'
import { ArtistPage } from './pages/Artist'
import { CollabsPage } from './pages/Collabs'
import { AlbumsPage } from './pages/Albums'
import { AlbumPage } from './pages/Album'
import { SearchPage } from './pages/Search'
import { LicensingPage } from './pages/Licensing'
import { AboutPage } from './pages/About'
import { TeamPage } from './pages/Team'
import { NotFoundPage } from './pages/NotFound'

function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, search])
  return null
}

export default function App() {
  return (
    <PlayerProvider>
      <ScrollToTop />
      <div className="app-shell">
        <div className="yt-shell" aria-hidden>
          <div id="jms-yt-player" />
        </div>
        <Header />
        <main className="site-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/music" element={<MusicPage />} />
            <Route path="/track/:slug" element={<TrackPage />} />
            <Route path="/artists" element={<ArtistsPage />} />
            <Route path="/artists/:slug" element={<ArtistPage />} />
            <Route path="/collabs" element={<CollabsPage />} />
            <Route path="/albums" element={<AlbumsPage />} />
            <Route path="/albums/:slug" element={<AlbumPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/licensing" element={<LicensingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
        <PlayerBar />
      </div>
    </PlayerProvider>
  )
}
