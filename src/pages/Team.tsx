import { Link } from 'react-router-dom'
import { artistImage, data, getArtist } from '../lib/data'
import { team, contact } from '../lib/team'
import { ArrowIcon } from '../components/Icons'
import { useTitle } from '../lib/useTitle'

export function TeamPage() {
  useTitle('Our team')

  return (
    <div className="page team-page">
      <header className="page-head">
        <span className="section-kicker">The label</span>
        <h1>Our team</h1>
        <p>
          The people behind JMS Records. Most of the team also release music on the label — open a profile to hear
          what they make when they are not listening to demos.
        </p>
      </header>

      <ul className="team-grid">
        {team.map((member) => {
          const artist = member.artistSlug ? getArtist(member.artistSlug) : undefined
          const image = artist ? artistImage(artist) : data.channel.logo
          const roleLabel = member.roles.join(' & ')

          const card = (
            <>
              <span className={`team-avatar ${artist?.avatar ? 'is-photo' : 'is-logo'}`}>
                <img src={image} alt="" loading="lazy" />
              </span>
              <span className="team-body">
                <strong>{member.name}</strong>
                <span className="team-roles">
                  {member.roles.map((role) => (
                    <span key={role} className="team-role">
                      {role}
                    </span>
                  ))}
                </span>
                <span className={`team-note ${artist ? '' : 'is-muted'}`}>
                  {artist ? 'Artist profile' : 'Label only'}
                </span>
              </span>
              {artist ? <ArrowIcon size={15} className="team-arrow" /> : null}
            </>
          )

          return (
            <li key={member.name}>
              {artist ? (
                <Link
                  to={`/artists/${artist.slug}`}
                  className="team-card"
                  aria-label={`${member.name}, ${roleLabel} — artist profile`}
                >
                  {card}
                </Link>
              ) : (
                <div className="team-card is-static" aria-label={`${member.name}, ${roleLabel}`}>
                  {card}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <section className="team-notes">
        <div>
          <h2>How the label runs</h2>
          <p>
            JMS Records is run by a small team: an owner and president steering the label, and an A&amp;R group who
            listen to every demo, sign the releases and work with the artists on how they come out.
          </p>
        </div>
        <div>
          <h2>Want to join the roster?</h2>
          <p>Send us a demo through the form — the same A&amp;R team listens to every submission.</p>
          <a className="btn btn-primary" href={data.channel.demoForm} target="_blank" rel="noreferrer">
            Send a demo <ArrowIcon size={14} />
          </a>
        </div>
      </section>

      <div className="page-cta">
        <div>
          <h2>Talk to the team</h2>
          <p>
            Our Discord is where the artists and creators hang out — or email {contact?.name ?? 'the label'} at{' '}
            {contact?.email ? (
              <a className="team-mail" href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            ) : null}
            .
          </p>
        </div>
        <div className="page-cta-actions">
          {contact?.email ? (
            <a className="btn btn-ghost" href={`mailto:${contact.email}`}>
              Email {contact.name}
            </a>
          ) : null}
          <a className="btn btn-ghost" href={data.channel.discord} target="_blank" rel="noreferrer">
            Join the Discord <ArrowIcon size={15} />
          </a>
        </div>
      </div>
    </div>
  )
}
