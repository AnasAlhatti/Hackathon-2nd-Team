import { Clock3, HeartHandshake, MapPinned, ShieldCheck } from 'lucide-react'
import logoSlogan from '../../assets/brand/livo-logo-slogan.png'
import photoEducation from '../../assets/brand/photo-education.webp'
import photoEnvironment from '../../assets/brand/photo-environment.webp'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Words } from '../../components/ui/Motion.tsx'

export default function AboutPage() {
  return (
    <>
      <section className="py-16 lg:py-24">
        <div className="wrap grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-sm font-bold tracking-[0.14em] text-coral-600 uppercase">About LIVO</p>
            <h1 className="mt-3 text-4xl font-extrabold text-ink sm:text-6xl"><Words text="People want to help. Time is the problem." step={0.07} /></h1>
            <p className="mt-6 text-lg leading-relaxed text-muted">
              Traditional volunteering often asks for long commitments and paperwork. Meanwhile, organizations have small, urgent tasks and no quick way
              to find people. LIVO connects the two with short tasks that have a clear time and place, and keeps every hour on record.
            </p>
          </div>
          <div className="rounded-panel border border-line bg-white p-10 shadow-soft">
            <img src={logoSlogan} alt="LIVO – Connect through kindness." className="mx-auto w-full max-w-sm" />
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="stagger wrap grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            [Clock3, 'Short by design', 'Most tasks take one to two hours and start and end on the same day.'],
            [MapPinned, 'Local first', 'Tasks are placed on a map so you can help in your own neighbourhood.'],
            [ShieldCheck, 'Verified', 'Organizations are reviewed, and attendance is confirmed with a QR scan.'],
            [HeartHandshake, 'Open to all causes', 'Food, education, health, environment, elderly care and more.'],
          ].map(([Icon, title, body]) => {
            const I = Icon as typeof Clock3
            return (
              <div key={title as string} className="rounded-card border border-line p-6">
                <I className="size-6 text-forest-600" />
                <p className="mt-4 font-display text-lg font-bold text-ink">{title as string}</p>
                <p className="mt-2 text-muted">{body as string}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="py-20">
        <div className="wrap grid items-center gap-10 lg:grid-cols-2">
          <div className="stagger grid grid-cols-2 gap-4">
            <img src={photoEnvironment} alt="Volunteers planting a tree" className="aspect-[3/4] w-full rounded-card object-cover" loading="lazy" />
            <img src={photoEducation} alt="A volunteer handing a school bag to a child" className="mt-10 aspect-[3/4] w-full rounded-card object-cover" loading="lazy" />
          </div>
          <div>
            <h2 data-reveal className="text-3xl font-bold text-ink sm:text-4xl">Built at a hackathon, built to last</h2>
            <p className="mt-4 text-lg text-muted">
              LIVO is being built by a team of four. This version focuses on the core loop: approved organizations, tasks on a map, applications, QR
              attendance, hours and badges, and two careful AI assistants.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/explore" size="lg">
                Explore tasks
              </ButtonLink>
              <ButtonLink to="/register" variant="secondary" size="lg">
                Create an account
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
