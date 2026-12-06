import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** class for the inner scrolling track, e.g. "chip-row" or "artist-strip" */
  trackClassName?: string
  className?: string
  label?: string
  /** optional ARIA role for the inner track, e.g. "list" */
  trackRole?: string
}

/**
 * Horizontal scroller with the raw edges fixed: a vertical mouse wheel moves the row,
 * arrows appear when there is more to see, and the scrollbar is no longer hidden.
 */
export function ScrollRow({ children, trackClassName = 'chip-row', className = '', label, trackRole }: Props) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: false, end: false })

  const update = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const max = track.scrollWidth - track.clientWidth
    setEdges({ start: track.scrollLeft > 4, end: max > 4 && track.scrollLeft < max - 4 })
  }, [])

  useEffect(() => {
    update()
    const track = trackRef.current
    if (!track) return
    const observer = new ResizeObserver(update)
    observer.observe(track)
    return () => observer.disconnect()
  }, [update])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const onWheel = (event: WheelEvent) => {
      if (track.scrollWidth <= track.clientWidth) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return // horizontal input already works
      const max = track.scrollWidth - track.clientWidth
      // at either end, hand the gesture back to the page so it does not feel stuck
      if ((event.deltaY < 0 && track.scrollLeft <= 0) || (event.deltaY > 0 && track.scrollLeft >= max - 1)) return
      event.preventDefault()
      track.scrollLeft += event.deltaY
    }
    track.addEventListener('wheel', onWheel, { passive: false })
    return () => track.removeEventListener('wheel', onWheel)
  }, [])

  const nudge = (direction: 1 | -1) => {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({ left: direction * Math.max(220, track.clientWidth * 0.7), behavior: 'smooth' })
  }

  return (
    <div className={`scroll-row ${className}`}>
      <button
        type="button"
        className={`scroll-nudge is-start ${edges.start ? 'is-visible' : ''}`}
        tabIndex={edges.start ? 0 : -1}
        aria-hidden={!edges.start}
        aria-label={label ? `Scroll ${label} left` : 'Scroll left'}
        onClick={() => nudge(-1)}
      >
        <Chevron direction="left" />
      </button>

      <div className={`${trackClassName} scroll-track`} ref={trackRef} onScroll={update} role={trackRole}>
        {children}
      </div>

      <button
        type="button"
        className={`scroll-nudge is-end ${edges.end ? 'is-visible' : ''}`}
        tabIndex={edges.end ? 0 : -1}
        aria-hidden={!edges.end}
        aria-label={label ? `Scroll ${label} right` : 'Scroll right'}
        onClick={() => nudge(1)}
      >
        <Chevron direction="right" />
      </button>
    </div>
  )
}

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d={direction === 'left' ? 'M15 5 8 12l7 7' : 'M9 5l7 7-7 7'}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
