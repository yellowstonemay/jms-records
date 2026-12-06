import type { Track } from '../types'
import { DownloadIcon } from './Icons'

type Props = {
  track: Track
  className?: string
  label?: string
  /** icon-only, for tight rows */
  compact?: boolean
}

/**
 * Downloads only exist where the label hosts or links a file, so this renders nothing
 * otherwise rather than offering a button that cannot work.
 */
export function DownloadLink({ track, className = '', label = 'Download', compact = false }: Props) {
  const file = track.download
  if (!file) return null

  const isLocal = file.source === 'local'

  return (
    <a
      className={className}
      href={file.url}
      // the download attribute is ignored cross-origin, so Drive links open in a new tab
      download={isLocal ? file.fileName : undefined}
      target={isLocal ? undefined : '_blank'}
      rel={isLocal ? undefined : 'noreferrer'}
      title={`Download ${file.fileName}`}
      aria-label={`Download ${track.title} by ${track.artistLabel} as ${file.fileName}`}
    >
      <DownloadIcon size={compact ? 15 : 16} />
      {compact ? null : <span>{label}</span>}
    </a>
  )
}
