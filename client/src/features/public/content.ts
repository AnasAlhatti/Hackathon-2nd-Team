import { ClipboardCheck, MapPinned, QrCode, ScanLine, Sparkles, Star, Users } from 'lucide-react'

export const STEPS = [
  { icon: MapPinned, title: 'Find', body: 'Browse the map for a task near you that fits your free time.' },
  { icon: ClipboardCheck, title: 'Apply', body: 'Answer the organization’s questions and send your application.' },
  { icon: QrCode, title: 'Check in', body: 'Once accepted, show your personal QR code when you arrive.' },
  { icon: Star, title: 'Earn hours', body: 'Your verified hours and badges add up in one profile.' },
]

export const ORG_BENEFITS = [
  { icon: Users, title: 'Reach volunteers faster', body: 'Publish a task with a map pin and nearby volunteers can apply the same day.' },
  { icon: ClipboardCheck, title: 'Review applicants', body: 'See each applicant’s profile, hours and answers to your questions before you accept.' },
  { icon: ScanLine, title: 'Track attendance', body: 'Scan QR codes from any phone or laptop. No paper lists.' },
  { icon: Sparkles, title: 'Learn what works', body: 'Your numbers, an AI summary and three concrete recommendations.' },
]
