import { Compass } from 'lucide-react'
import { LogoMark } from '../../components/shared/Logo.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'

export default function NotFoundPage() {
  return (
    <section className="py-24">
      <div className="wrap flex flex-col items-center text-center">
        <LogoMark className="h-16" />
        <h1 className="mt-6 text-4xl font-bold text-ink">This page took a day off</h1>
        <p className="mt-3 max-w-md text-muted">The page you are looking for does not exist or was moved.</p>
        <div className="mt-8 flex gap-3">
          <ButtonLink to="/">Back home</ButtonLink>
          <ButtonLink to="/explore" variant="secondary" icon={<Compass className="size-4" />}>
            Explore tasks
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
