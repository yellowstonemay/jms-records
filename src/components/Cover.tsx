import { useState } from 'react'
import type { Track } from '../types'

type Props = {
  track: Track
  className?: string
  size?: 'small' | 'medium' | 'large'
}

/** Cover art with a graceful fall back to the YouTube still frame if the store image 404s. */
export function Cover({ track, className = '' }: Props) {
  const [src, setSrc] = useState(track.cover || `https://i.ytimg.com/vi/${track.id}/hqdefault.jpg`)

  return (
    <img
      src={src}
      alt={`${track.title} cover art`}
      className={`cover ${className}`}
      loading="lazy"
      decoding="async"
      onError={() => {
        const fallback = `https://i.ytimg.com/vi/${track.id}/hqdefault.jpg`
        if (src !== fallback) setSrc(fallback)
      }}
    />
  )
}
