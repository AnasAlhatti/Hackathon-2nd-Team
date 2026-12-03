import { registerVolunteerSchema, type Location } from '@volunteer-hours/shared'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { LocationPicker } from '../../components/shared/LocationPicker.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Field, Input } from '../../components/ui/Field.tsx'
import { InlineError } from '../../components/ui/States.tsx'
import { authApi } from '../../lib/endpoints.ts'
import { errorMessage, fieldErrors, issuesToFields } from '../../lib/errors.ts'
import { useAuth } from './AuthProvider.tsx'
import { AuthShell } from './AuthShell.tsx'

export default function RegisterVolunteerPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [location, setLocation] = useState<Location | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const parsed = registerVolunteerSchema.safeParse({ ...form, location })
    if (!parsed.success) {
      const errs = issuesToFields(parsed.error.issues)
      if (!location) errs.location = 'Choose your area from the list'
      setErrors(errs)
      return
    }
    setErrors({})
    setLoading(true)
    try {
      const res = await authApi.registerVolunteer(parsed.data)
      signIn(res)
      navigate('/volunteer', { replace: true })
    } catch (error) {
      setErrors(fieldErrors(error))
      setFormError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Create your volunteer account"
      subtitle={
        <>
          It takes a minute. Representing an organization?{' '}
          <Link to="/register/organization" className="font-semibold text-forest-700 hover:underline">
            Register it here
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <InlineError>{formError}</InlineError>
        <Field label="Full name" error={errors.name}>
          {(p) => <Input {...p} autoComplete="name" value={form.name} onChange={set('name')} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" error={errors.email}>
            {(p) => <Input {...p} type="email" autoComplete="email" value={form.email} onChange={set('email')} />}
          </Field>
          <Field label="Phone" error={errors.phone} hint="Shared only with organizations you apply to">
            {(p) => <Input {...p} type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} />}
          </Field>
        </div>
        <Field label="Password" error={errors.password} hint="At least 8 characters">
          {(p) => <Input {...p} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />}
        </Field>
        <Field label="Your area" error={errors.location} hint="Used to show tasks near you. You can change it later.">
          {(p) => <LocationPicker id={p.id} invalid={Boolean(errors.location)} value={location} onChange={setLocation} showMap={false} />}
        </Field>
        <Button type="submit" size="lg" loading={loading}>
          Create account
        </Button>
        <p className="text-center text-xs text-muted">
          By creating an account you agree to the{' '}
          <Link to="/terms" className="underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  )
}
