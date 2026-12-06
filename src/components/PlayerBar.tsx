import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePlayer } from '../player/PlayerProvider'
import { formatDuration } from '../lib/format'
import { Cover } from './Cover'
import { DownloadLink } from './DownloadLink'
import { PauseIcon, PlayIcon, QueueIcon, SkipIcon, VolumeIcon, YouTubeIcon, CloseIcon, EqualizerIcon } from './Icons'

export function PlayerBar() {
  const {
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
    toggle,
    next,
    previous,
    seek,
    changeVolume,
    toggleMute,
  } = usePlayer()
  const [queueOpen, setQueueOpen] = useState(false)

  useEffect(() => {
    document.body.classList.toggle('has-player', Boolean(current))
    return () => document.body.classList.remove('has-player')
  }, [current])

  if (!current) return null

  const total = duration || current.duration || 0
  const percent = total > 0 ? Math.min(100, (time / total) * 100) : 0

  return (
    <div className="player-bar" role="region" aria-label="Music player">
      {error ? (
        <div className="player-alert" role="status">
          {error}{' '}
          <a href={`https://www.youtube.com/watch?v=${current.id}`} target="_blank" rel="noreferrer">
            Watch on YouTube ↗
          </a>
        </div>
      ) : null}

      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
        <input
          className="progress-input"
          type="range"
          min={0}
          max={Math.max(1, Math.floor(total))}
          step={1}
          value={Math.min(Math.floor(time), Math.max(1, Math.floor(total)))}
          onChange={(event) => seek(Number(event.target.value))}
          aria-label="Seek"
        />
      </div>

      <div className="player-inner">
        <div className="player-track">
          <Cover track={current} className="player-cover" />
          <div className="player-meta">
            <Link to={`/track/${current.slug}`} className="player-title">
              {current.title}
            </Link>
            <span className="player-artist">{current.artistLabel}</span>
          </div>
        </div>

        <div className="player-controls">
          <button type="button" className="icon-btn ghost" onClick={previous} aria-label="Previous track" title="Previous">
            <SkipIcon size={16} back />
          </button>
          <button
            type="button"
            className={`player-play ${buffering ? 'is-buffering' : ''}`}
            onClick={toggle}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <button type="button" className="icon-btn ghost" onClick={next} aria-label="Next track" title="Next">
            <SkipIcon size={16} />
          </button>
        </div>

        <div className="player-right">
          <span className="player-time">
            {formatDuration(time)} <span className="dim">/ {formatDuration(total)}</span>
          </span>

          <div className="volume-control">
            <button type="button" className="icon-btn ghost" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
              <VolumeIcon muted={muted || volume === 0} />
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((muted ? 0 : volume) * 100)}
              onChange={(event) => changeVolume(Number(event.target.value) / 100)}
              aria-label="Volume"
            />
          </div>

          <div className="queue-wrap">
            <button
              type="button"
              className={`icon-btn ghost ${queueOpen ? 'is-active' : ''}`}
              onClick={() => setQueueOpen((open) => !open)}
              aria-label="Play queue"
              aria-expanded={queueOpen}
            >
              <QueueIcon />
            </button>
            {queueOpen && (
              <div className="queue-panel">
                <div className="queue-head">
                  <span>Up next</span>
                  <button type="button" className="icon-btn ghost" onClick={() => setQueueOpen(false)} aria-label="Close queue">
                    <CloseIcon size={16} />
                  </button>
                </div>
                <ul className="queue-list">
                  {queue.map((item, itemIndex) => (
                    <li key={item.id} className={itemIndex === index ? 'is-current' : ''}>
                      <span className="queue-index">
                        {itemIndex === index ? <EqualizerIcon size={12} /> : itemIndex + 1}
                      </span>
                      <div className="queue-text">
                        <Link to={`/track/${item.slug}`}>{item.title}</Link>
                        <span>{item.artistLabel}</span>
                      </div>
                      <span className="queue-time">{formatDuration(item.duration)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <DownloadLink track={current} className="icon-btn ghost player-dl" compact />

          <a
            className="icon-btn ghost player-yt"
            href={`https://www.youtube.com/watch?v=${current.id}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Watch on YouTube"
            title="Watch on YouTube"
          >
            <YouTubeIcon size={18} />
          </a>
        </div>
      </div>
    </div>
  )
}
