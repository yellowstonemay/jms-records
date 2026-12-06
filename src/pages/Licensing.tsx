import { useState } from 'react'
import { Link } from 'react-router-dom'
import { data, latestTracks } from '../lib/data'
import { CheckIcon, CopyIcon, ArrowIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'

const TEMPLATE = `Track: Artist - Song Title
Music provided by JMS Records`

export function LicensingPage() {
  useTitle('Licensing')
  const [copied, setCopied] = useState(false)
  const example = latestTracks[0]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(TEMPLATE)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="page prose-page">
      <header className="page-head">
        <span className="section-kicker">Licensing</span>
        <h1>Free to use. Credit the artist.</h1>
        <p>
          JMS Records exists so creators can soundtrack their videos without paying for a licence. Every release is
          free to use — the only thing we ask for is the credit line.
        </p>
      </header>

      <section className="rules">
        <article className="rule">
          <span className="rule-num">01</span>
          <h3>Use it anywhere you create</h3>
          <p>
            JMS releases are free to use in videos, streams, edits and short-form content — YouTube, Twitch, TikTok,
            Instagram, wherever you post.
          </p>
        </article>
        <article className="rule">
          <span className="rule-num">02</span>
          <h3>Paste the credit line</h3>
          <p>
            Every track page has a <em>Credit this track</em> panel with the exact text to use. Copy it into your
            description and the artist gets the recognition.
          </p>
        </article>
        <article className="rule">
          <span className="rule-num">03</span>
          <h3>Never re-upload the track</h3>
          <p>
            Do not upload the song on its own, claim it as yours, or distribute it as a standalone release. Use it in
            your content, not as your content.
          </p>
        </article>
      </section>

      <section className="credit-card">
        <div className="credit-card-head">
          <div>
            <h2>The credit template</h2>
            <p>Two lines. That is the whole deal.</p>
          </div>
          <button type="button" className="btn btn-small" onClick={copy}>
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            {copied ? 'Copied' : 'Copy template'}
          </button>
        </div>
        <pre className="credit-block">{TEMPLATE}</pre>
        {example ? (
          <p className="credit-example">
            Real example — <Link to={`/track/${example.slug}`}>{example.title}</Link>:
            <br />
            <code>Track: {example.artistLabel} - {example.title}</code>
            <br />
            <code>Music provided by JMS Records</code>
          </p>
        ) : null}
      </section>

      <section className="prose">
        <h2>How to credit a track</h2>
        <ol className="steps">
          <li>
            <strong>Find the release.</strong> Search the <Link to="/music">catalogue</Link> or look the track up on
            the <a href={data.channel.url} target="_blank" rel="noreferrer">JMS Records YouTube channel</a>.
          </li>
          <li>
            <strong>Open the track page.</strong> The <em>Credit this track</em> panel holds the exact text, including
            featured artists.
          </li>
          <li>
            <strong>Paste it in your description.</strong> Keep the artist name and the “Music provided by JMS
            Records” line intact.
          </li>
        </ol>

        <h2>Partner releases</h2>
        <p>
          Some uploads are released together with <strong>Outbreak Sound</strong> or as part of an EP. Those tracks
          name the partner channel in the credit block on their release page — copy that block rather than the
          template so nobody gets missed.
        </p>

        <h2>Good to know</h2>
        <ul className="bullets">
          <li>
            Covers on this site come from the release&apos;s Spotify or Apple Music artwork where it exists, and from
            the YouTube still otherwise.
          </li>
          <li>
            Streaming buttons open the official store page for the release. If a release was never distributed, the
            button points to that store&apos;s search instead of inventing a link.
          </li>
          <li>
            Questions about a specific use? Reach the label through the{' '}
            <a href={data.channel.url} target="_blank" rel="noreferrer">
              YouTube channel
            </a>
            .
          </li>
        </ul>
      </section>

      <div className="page-cta">
        <div>
          <h2>Ready to score your next video?</h2>
          <p>{data.stats.tracks} releases, {data.stats.genres} genres, zero fees.</p>
        </div>
        <Link to="/music" className="btn btn-primary">
          Browse the catalogue <ArrowIcon size={15} />
        </Link>
      </div>
    </div>
  )
}
