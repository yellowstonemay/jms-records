import type { ReactNode } from 'react'
import type { Track } from '../types'
import { appleSearchUrl, spotifySearchUrl } from '../lib/format'
import { AppleIcon, ArrowIcon, SoundCloudIcon, SpotifyIcon, YouTubeIcon } from './Icons'

type Platform = {
  key: string
  name: string
  href: string
  kind: 'direct' | 'search'
  icon: ReactNode
  tone: string
}

export function platformList(track: Track): Platform[] {
  const query = `${track.artistLabel} ${track.title}`
  const list: Platform[] = [
    {
      key: 'spotify',
      name: 'Spotify',
      href: track.links.spotify ?? spotifySearchUrl(query),
      kind: track.links.spotify ? 'direct' : 'search',
      icon: <SpotifyIcon size={18} />,
      tone: 'spotify',
    },
    {
      key: 'apple',
      name: 'Apple Music',
      href: track.links.appleMusic ?? appleSearchUrl(query),
      kind: track.links.appleMusic ? 'direct' : 'search',
      icon: <AppleIcon size={18} />,
      tone: 'apple',
    },
    {
      key: 'youtube',
      name: 'YouTube',
      href: track.links.youtube,
      kind: 'direct',
      icon: <YouTubeIcon size={18} />,
      tone: 'youtube',
    },
  ]

  const extras: Array<[string, string | null, string]> = [
    ['YouTube Music', track.links.youtubeMusic, 'YouTube Music'],
    ['Amazon Music', track.links.amazonMusic, 'Amazon Music'],
    ['Tidal', track.links.tidal, 'Tidal'],
    ['Deezer', track.links.deezer, 'Deezer'],
  ]

  for (const [name, href] of extras) {
    if (href) {
      list.push({
        key: name,
        name,
        href,
        kind: 'direct',
        icon: <ArrowIcon size={16} />,
        tone: 'other',
      })
    }
  }

  if (track.links.soundcloud) {
    list.push({
      key: 'soundcloud',
      name: 'SoundCloud',
      href: track.links.soundcloud,
      kind: 'direct',
      icon: <SoundCloudIcon size={18} />,
      tone: 'other',
    })
  }

  return list
}

export function PlatformLinks({ track }: { track: Track }) {
  const platforms = platformList(track)

  return (
    <ul className="platform-list">
      {platforms.map((platform) => (
        <li key={platform.key}>
          <a
            href={platform.href}
            target="_blank"
            rel="noreferrer"
            className={`platform-row tone-${platform.tone}`}
            title={platform.kind === 'search' ? `Search ${platform.name}` : `Listen on ${platform.name}`}
          >
            <span className="platform-icon">{platform.icon}</span>
            <span className="platform-name">{platform.name}</span>
            <span className={`platform-action ${platform.kind}`}>
              {platform.kind === 'direct' ? 'Listen' : 'Search'}
              <ArrowIcon size={13} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
