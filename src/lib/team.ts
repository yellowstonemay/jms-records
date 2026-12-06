export type TeamMember = {
  name: string
  role: string
  /** catalogue artist page for the people who also release music under this name */
  artistSlug?: string
}

export const team: TeamMember[] = [
  { name: 'Cai', role: 'Owner' },
  { name: 'AIM', role: 'President', artistSlug: 'aim' },
  { name: 'Sairo', role: 'A&R', artistSlug: 'sairo' },
  { name: 'JA$ØØN', role: 'A&R', artistSlug: 'ja-oon' },
  // the A&R lead who also releases as KXELITH
  { name: 'Kaelith', role: 'A&R', artistSlug: 'kxelith' },
  { name: 'Ascex', role: 'A&R' },
]
