import { ArrowRight, Building2, HeartHandshake } from 'lucide-react'
import { Link } from 'react-router'
import { AuthShell } from './AuthShell.tsx'

export default function RegisterPage() {
  const options = [
    {
      to: '/register/volunteer',
      icon: HeartHandshake,
      title: 'I want to volunteer',
      body: 'Find short tasks near you, apply in a minute and collect verified hours.',
      tone: 'bg-coral-100 text-coral-700',
    },
    {
      to: '/register/organization',
      icon: Building2,
      title: 'We are an organization',
      body: 'Publish tasks, choose volunteers and confirm attendance with QR codes. Requires approval.',
      tone: 'bg-sage-100 text-forest-700',
    },
  ]
  return (
    <AuthShell
      title="Join LIVO"
      subtitle={
        <>
          How would you like to use LIVO? Already have an account?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <div className="grid gap-4">
        {options.map((o) => (
          <Link
            key={o.to}
            to={o.to}
            className="group flex items-center gap-4 rounded-card border border-line p-5 transition hover:-translate-y-0.5 hover:border-forest-500 hover:shadow-lift"
          >
            <span className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${o.tone}`}>
              <o.icon className="size-7" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold text-ink">{o.title}</span>
              <span className="mt-1 block text-sm text-muted">{o.body}</span>
            </span>
            <ArrowRight className="size-5 text-forest-600 transition group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </AuthShell>
  )
}
