import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="page not-found">
      <span className="not-found-code">404</span>
      <h1>That track left the building</h1>
      <p>The page you are looking for is not in the catalogue. The music, however, is one click away.</p>
      <div className="not-found-actions">
        <Link to="/music" className="btn btn-primary">
          Browse all music
        </Link>
        <Link to="/" className="btn btn-ghost">
          Back home
        </Link>
      </div>
    </div>
  )
}
