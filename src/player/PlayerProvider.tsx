import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Track } from '../types'

type YTPlayer = {
  playVideo: () => void
  pauseVideo: () => void
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  setVolume: (volume: number) => void
  getCurrentTime: () => number
  getDuration: () => number
  mute: () => void
  unMute: () => void
  destroy: () => void
}

type YTNamespace = {
  Player: new (element: HTMLElement | string, options: Record<string, unknown>) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace & { loaded?: number }
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YTNamespace> | null = null

function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise

  apiPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve(window.YT as YTNamespace)
    }
    if (!document.querySelector('script[data-jms-yt-api]')) {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.dataset.jmsYtApi = 'true'
      document.head.appendChild(script)
    }
  })

  return apiPromise
}

const ERROR_MESSAGES: Record<number, string> = {
  2: 'That video id looks invalid.',
  5: 'This track cannot play inside the embed player.',
  100: 'This video is private or has been removed.',
  101: 'The uploader does not allow embedded playback.',
  150: 'The uploader does not allow embedded playback.',
}

type PlayerContextValue = {
  current: Track | null
  queue: Track[]
  index: number
  playing: boolean
  buffering: boolean
  time: number
  duration: number
  volume: number
  muted: boolean
  error: string | null
  playTrack: (track: Track, queue?: Track[]) => void
  toggle: () => void
  next: () => void
  previous: () => void
  seek: (seconds: number) => void
  changeVolume: (volume: number) => void
  toggleMute: () => void
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

export function PlayerProvider({ children }: { children: ReactNode }) {
  const playerRef = useRef<YTPlayer | null>(null)
  const pendingRef = useRef<Track | null>(null)
  const [ready, setReady] = useState(false)
  const [current, setCurrent] = useState<Track | null>(null)
  const [queue, setQueue] = useState<Track[]>([])
  const [index, setIndex] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    loadYouTubeApi().then((YT) => {
      if (cancelled || playerRef.current) return
      const player = new YT.Player('jms-yt-player', {
        height: '180',
        width: '320',
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          playsinline: 1,
          modestbranding: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (cancelled) return
            playerRef.current = player
            player.setVolume(volume * 100)
            setReady(true)
          },
          onStateChange: (event: { data: number }) => {
            if (event.data === 1) {
              setPlaying(true)
              setBuffering(false)
            } else if (event.data === 2) {
              setPlaying(false)
              setBuffering(false)
            } else if (event.data === 3) {
              setBuffering(true)
            } else if (event.data === 0) {
              setPlaying(false)
              setTime(0)
              nextRef.current()
            }
          },
          onError: (event: { data: number }) => {
            setError(ERROR_MESSAGES[event.data] ?? 'Something went wrong while playing this track.')
            setPlaying(false)
            setBuffering(false)
          },
        },
      })
    })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startTrack = useCallback(
    (track: Track) => {
      setError(null)
      setCurrent(track)
      setTime(0)
      setDuration(track.duration)
      const player = playerRef.current
      if (player) {
        player.loadVideoById({ videoId: track.id })
        player.playVideo()
      } else {
        pendingRef.current = track
      }
    },
    [],
  )

  useEffect(() => {
    if (ready && pendingRef.current) {
      const track = pendingRef.current
      pendingRef.current = null
      startTrack(track)
    }
  }, [ready, startTrack])

  const playTrack = useCallback(
    (track: Track, nextQueue?: Track[]) => {
      if (nextQueue) {
        setQueue(nextQueue)
        setIndex(nextQueue.findIndex((item) => item.id === track.id))
      } else {
        setQueue((existing) => {
          const found = existing.findIndex((item) => item.id === track.id)
          if (found >= 0) {
            setIndex(found)
            return existing
          }
          setIndex(existing.length)
          return [...existing, track]
        })
      }

      if (current?.id === track.id) {
        if (playing) {
          playerRef.current?.pauseVideo()
          setPlaying(false)
        } else {
          playerRef.current?.playVideo()
          setPlaying(true)
        }
        return
      }
      startTrack(track)
    },
    [current?.id, playing, startTrack],
  )

  const step = useCallback(
    (direction: 1 | -1) => {
      if (!queue.length) return
      const nextIndex = (index + direction + queue.length) % queue.length
      const nextTrack = queue[nextIndex]
      if (!nextTrack) return
      setIndex(nextIndex)
      startTrack(nextTrack)
    },
    [index, queue, startTrack],
  )

  const next = useCallback(() => step(1), [step])
  const previous = useCallback(() => step(-1), [step])

  const nextRef = useRef(next)
  useEffect(() => {
    nextRef.current = next
  }, [next])

  const toggle = useCallback(() => {
    const player = playerRef.current
    if (!current) {
      const first = queue[0]
      if (first) playTrack(first)
      return
    }
    if (!player) return
    if (playing) {
      player.pauseVideo()
      setPlaying(false)
    } else {
      player.playVideo()
      setPlaying(true)
    }
  }, [current, playing, playTrack, queue])

  const seek = useCallback((seconds: number) => {
    playerRef.current?.seekTo(Math.max(0, seconds), true)
    setTime(Math.max(0, seconds))
  }, [])

  const changeVolume = useCallback((value: number) => {
    const clamped = Math.min(1, Math.max(0, value))
    setVolume(clamped)
    playerRef.current?.setVolume(clamped * 100)
    if (clamped === 0) {
      playerRef.current?.mute()
      setMuted(true)
    } else if (muted) {
      playerRef.current?.unMute()
      setMuted(false)
    }
  }, [muted])

  const toggleMute = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (muted) {
      player.unMute()
      player.setVolume(volume * 100)
      setMuted(false)
    } else {
      player.mute()
      setMuted(true)
    }
  }, [muted, volume])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      const player = playerRef.current
      if (!player) return
      const currentTime = player.getCurrentTime?.() ?? 0
      const total = player.getDuration?.() ?? 0
      setTime(currentTime)
      if (total > 0) setDuration(total)
    }, 400)
    return () => window.clearInterval(id)
  }, [playing])

  useEffect(() => {
    if (!current) return
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.code === 'Space') {
        event.preventDefault()
        toggle()
      }
      if (event.code === 'ArrowRight' && event.shiftKey) next()
      if (event.code === 'ArrowLeft' && event.shiftKey) previous()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, next, previous, toggle])

  const value = useMemo<PlayerContextValue>(
    () => ({
      current,
      queue,
      index,
      playing,
      buffering,
      time,
      duration,
      volume,
      muted,
      error,
      playTrack,
      toggle,
      next,
      previous,
      seek,
      changeVolume,
      toggleMute,
    }),
    [
      buffering,
      changeVolume,
      current,
      duration,
      error,
      index,
      muted,
      next,
      playTrack,
      playing,
      previous,
      queue,
      seek,
      time,
      toggle,
      toggleMute,
      volume,
    ],
  )

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext)
  if (!context) throw new Error('usePlayer must be used inside <PlayerProvider>')
  return context
}
