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
 * Renders a live download link when the label has a master for the track, otherwise a
 * dimmed placeholder so the feature stays visible. Audio is never pulled from YouTube:
 * the files come from the label's own Drive folder (scripts/match_drive_audio.py).
 */
export function DownloadLink({ track, className = '', label = 'Download', compact = false }: Props) {
  const file = track.download
  const icon = <DownloadIcon size={compact ? 15 : 16} />

  if (!file) {
    return (
      <span
        className={`${className} is-unavailable`}
        title={`No download available for ${track.title}`}
        aria-hidden="true"
      >
        {icon}
        {compact ? null : <span>{label}</span>}
      </span>
    )
  }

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
      {icon}
      {compact ? null : <span>{label}</span>}
    </a>
  )
}
