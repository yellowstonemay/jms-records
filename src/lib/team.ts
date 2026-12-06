export type TeamMember = {
  name: string
  roles: string[]
  /** catalogue artist page for the people who also release music under this name */
  artistSlug?: string
  email?: string
}

export const team: TeamMember[] = [
  { name: 'Cai', roles: ['Owner', 'CEO'] },
  { name: 'AIM', roles: ['President', 'COO', 'A&R'], artistSlug: 'aim', email: 'njdevilyouth6@gmail.com' },
  { name: 'Sairo', roles: ['A&R'], artistSlug: 'sairo' },
  { name: 'JA$ØØN', roles: ['A&R'], artistSlug: 'ja-oon' },
  // the A&R lead who also releases as KXELITH
  { name: 'Kaelith', roles: ['A&R'], artistSlug: 'kxelith' },
  { name: 'Ascex', roles: ['A&R'] },
]

/** whoever takes the label mail */
export const contact = team.find((member) => member.email)
