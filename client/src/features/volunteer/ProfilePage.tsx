import { updateVolunteerSchema, type Location, type VolunteerProfile } from '@volunteer-hours/shared'
import { Camera, Plus, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { checkLocalFile } from '../../components/shared/FileDrop.tsx'
import { LocationPicker } from '../../components/shared/LocationPicker.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Field, Input, Textarea } from '../../components/ui/Field.tsx'
import { Avatar, Card, PageHeader } from '../../components/ui/Misc.tsx'
import { ErrorState, PageLoader } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { volunteerApi } from '../../lib/endpoints.ts'
import { fieldErrors, issuesToFields } from '../../lib/errors.ts'
import { useAction, useVolunteerProfile } from '../../lib/queries.ts'
import { useAuth } from '../auth/AuthProvider.tsx'

export default function ProfilePage() {
  const { data, isLoading, error, refetch } = useVolunteerProfile()
  if (isLoading) return <PageLoader />
  if (error || !data) return <ErrorState error={error} onRetry={() => void refetch()} />
  return <ProfileForm profile={data} />
}

function ProfileForm({ profile }: { profile: VolunteerProfile }) {
  const { refresh } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: profile.name, phone: profile.phone, bio: profile.bio ?? '' })
  const [skills, setSkills] = useState<string[]>(profile.skills)
  const [skillInput, setSkillInput] = useState('')
  const [location, setLocation] = useState<Location>(profile.location)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileRef = useRef<HTMLInputElement>(null)

  const save = useAction(volunteerApi.update, { success: 'Profile saved', onSuccess: () => void refresh() })
  const upload = useAction(volunteerApi.uploadPhoto, { success: 'Photo updated' })

  const addSkill = () => {
    const s = skillInput.trim()
    if (!s || skills.includes(s) || skills.length >= 10) return
    setSkills([...skills, s.slice(0, 40)])
    setSkillInput('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const parsed = updateVolunteerSchema.safeParse({ ...form, bio: form.bio.trim() || null, skills, location })
    if (!parsed.success) {
      setErrors(issuesToFields(parsed.error.issues))
      return
    }
    setErrors({})
    save.mutate(parsed.data, { onError: (err) => setErrors(fieldErrors(err)) })
  }

  return (
    <>
      <PageHeader title="Profile" description="Organizations you apply to see this profile, including your email and phone. There is no public page." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[300px_1fr]" noValidate>
        <Card className="flex flex-col items-center p-6 text-center lg:self-start">
          <div className="relative">
            <Avatar name={profile.name} src={profile.photoUrl} size={112} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute end-0 bottom-0 flex size-10 items-center justify-center rounded-full border-4 border-white bg-forest-700 text-white transition hover:bg-forest-600"
              aria-label="Change photo"
            >
              <Camera className="size-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                const err = checkLocalFile(file, true)
                if (err) toast.show('error', err)
                else upload.mutate(file)
              }}
            />
          </div>
          <p className="mt-4 font-display text-lg font-bold text-ink">{profile.name}</p>
          <p className="text-sm text-muted">{profile.email}</p>
          <p className="mt-3 text-xs text-muted">Photo is optional. JPG or PNG, up to 5 MB.</p>
        </Card>

        <Card className="grid gap-5 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" error={errors.name}>
              {(p) => <Input {...p} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
            </Field>
            <Field label="Phone" error={errors.phone}>
              {(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}
            </Field>
          </div>
          <Field label="Email" hint="Contact the LIVO team to change your email.">
            {(p) => <Input {...p} value={profile.email} disabled />}
          </Field>
          <Field label="Short bio" optional error={errors.bio} hint={`${form.bio.length} / 500`}>
            {(p) => <Textarea {...p} maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A sentence or two about you and what you like to help with." />}
          </Field>
          <Field label="Skills" optional error={errors.skills} hint="Up to 10. Organizations see them when you apply.">
            {(p) => (
              <div className="grid gap-3">
                <div className="flex gap-2">
                  <Input
                    {...p}
                    value={skillInput}
                    maxLength={40}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addSkill()
                      }
                    }}
                    placeholder="e.g. First aid"
                    disabled={skills.length >= 10}
                  />
                  <Button variant="secondary" onClick={addSkill} disabled={!skillInput.trim() || skills.length >= 10} icon={<Plus className="size-4" />}>
                    Add
                  </Button>
                </div>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 py-1 ps-3 pe-1.5 text-sm font-medium text-forest-800">
                        {s}
                        <button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} className="rounded-full p-0.5 hover:bg-sage-200" aria-label={`Remove ${s}`}>
                          <X className="size-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Field>
          <Field label="Your area" hint="Used to show tasks near you when location access is off.">
            {(p) => <LocationPicker id={p.id} value={location} onChange={setLocation} />}
          </Field>
          <div className="flex justify-end">
            <Button type="submit" loading={save.isPending}>
              Save changes
            </Button>
          </div>
        </Card>
      </form>
    </>
  )
}
