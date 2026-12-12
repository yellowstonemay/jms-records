export type TeamMember = {
  name: string
  roles: string[]
  /** catalogue artist page for the people who also release music under this name */
  artistSlug?: string
  /** their own channel picture, for members without an artist page */
  avatar?: string
  email?: string
}

export const team: TeamMember[] = [
  { name: 'Cai', roles: ['Founder', 'Owner', 'CEO'] },
  { name: 'AIM', roles: ['President', 'COO', 'A&R', 'JMS Arcade'], artistSlug: 'aim', email: 'njdevilyouth6@gmail.com' },
  { name: 'Sairo', roles: ['A&R', 'JMS Arcade'], artistSlug: 'sairo' },
  { name: 'JA$ØØN', roles: ['A&R'], artistSlug: 'ja-oon' },
  // the A&R lead who also releases as KXELITH
  { name: 'Kaelith', roles: ['A&R'], artistSlug: 'kxelith' },
  { name: 'Aczex', roles: ['A&R'], avatar: '/images/team/aczex.jpg' },
]

/** whoever takes the label mail */
export const contact = team.find((member) => member.email)
