import { useEffect, useState } from 'react'
import type { Track } from '../types'

type Props = {
  track: Track
  className?: string
  size?: 'small' | 'medium' | 'large'
}

const stillFrame = (track: Track) => `https://i.ytimg.com/vi/${track.id}/hqdefault.jpg`

/** Cover art with a graceful fall back to the YouTube still frame if the store image 404s. */
export function Cover({ track, className = '' }: Props) {
  const [src, setSrc] = useState(track.cover || stillFrame(track))

  // the player bar reuses this instance as tracks change, so the source has to follow the track
  useEffect(() => {
    setSrc(track.cover || stillFrame(track))
  }, [track.id, track.cover])

  return (
    <img
      src={src}
      alt={`${track.title} cover art`}
      className={`cover ${className}`}
      loading="lazy"
      decoding="async"
      onError={() => {
        const fallback = stillFrame(track)
        if (src !== fallback) setSrc(fallback)
      }}
    />
  )
}
