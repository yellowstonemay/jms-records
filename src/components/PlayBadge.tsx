import type { MouseEvent } from 'react'
import type { Track } from '../types'
import { usePlayer } from '../player/PlayerProvider'
import { EqualizerIcon, PauseIcon, PlayIcon } from './Icons'

type Props = {
  track: Track
  queue?: Track[]
  className?: string
  label?: string
}

export function PlayBadge({ track, queue, className = '', label }: Props) {
  const { current, playing, playTrack, toggle } = usePlayer()
  const isCurrent = current?.id === track.id
  const isPlaying = isCurrent && playing

  const onClick = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    if (isCurrent) toggle()
    else playTrack(track, queue)
  }

  return (
    <button
      type="button"
      className={`play-badge ${isPlaying ? 'is-playing' : ''} ${className}`}
      onClick={onClick}
      aria-label={`${isPlaying ? 'Pause' : 'Play'} ${track.title} by ${track.artistLabel}`}
      title={label ?? (isPlaying ? 'Pause' : 'Play')}
    >
      {isPlaying ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
    </button>
  )
}

export function PlayButton({ track, queue, className = '', label }: Props) {
  const { current, playing, playTrack, toggle } = usePlayer()
  const isCurrent = current?.id === track.id
  const isPlaying = isCurrent && playing

  return (
    <button
      type="button"
      className={`btn btn-play ${isPlaying ? 'is-playing' : ''} ${className}`}
      onClick={() => (isCurrent ? toggle() : playTrack(track, queue))}
    >
      {isPlaying ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
      <span>{isPlaying ? 'Pause' : label ?? 'Play track'}</span>
    </button>
  )
}

export function PlayingIndicator({ track }: { track: Track }) {
  const { current, playing } = usePlayer()
  if (current?.id !== track.id) return null
  return (
    <span className={`playing-indicator ${playing ? 'is-playing' : ''}`} aria-hidden>
      <EqualizerIcon size={16} />
    </span>
  )
}
