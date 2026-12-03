import { registerOrganizationSchema, type Location } from '@volunteer-hours/shared'
import { ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { checkLocalFile, FileDrop } from '../../components/shared/FileDrop.tsx'
import { LocationPicker } from '../../components/shared/LocationPicker.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Field, Input, Textarea } from '../../components/ui/Field.tsx'
import { InlineError } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { authApi, organizationApi } from '../../lib/endpoints.ts'
import { errorMessage, fieldErrors, issuesToFields } from '../../lib/errors.ts'
import { useAuth } from './AuthProvider.tsx'
import { AuthShell } from './AuthShell.tsx'

export default function RegisterOrganizationPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', description: '', licenseNumber: '', websiteUrl: '' })
  const [location, setLocation] = useState<Location | null>(null)
  const [license, setLicense] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const { websiteUrl, ...rest } = form
    const parsed = registerOrganizationSchema.safeParse({ ...rest, ...(websiteUrl.trim() ? { websiteUrl: websiteUrl.trim() } : {}), location })
    const errs = parsed.success ? {} : issuesToFields(parsed.error.issues)
    if (!location) errs.location = 'Choose your address from the list'
    const fileError = license ? checkLocalFile(license) : 'Upload your licence document'
    if (fileError) errs.license = fileError
    if (!parsed.success || Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setErrors({})
    setLoading(true)
    try {
      const res = await authApi.registerOrganization(parsed.data)
      signIn(res)
      // The licence is uploaded right after registration (docs/api.md 5.1).
      try {
        await organizationApi.uploadLicense(license!)
      } catch (error) {
        toast.show('error', 'Your account was created, but the licence upload failed', `${errorMessage(error)} You can upload it from your profile.`)
      }
      navigate('/org/status', { replace: true })
    } catch (error) {
      setErrors(fieldErrors(error))
      setFormError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Register your organization"
      subtitle="The LIVO team reviews every organization before it can publish tasks. This usually takes a day."
      aside={
        <div>
          <ShieldCheck className="size-10 text-coral-400" />
          <p className="mt-4 font-display text-2xl font-bold">Why we review</p>
          <p className="mt-2 max-w-sm text-sage-100">Volunteers trust that every organization on LIVO is real. Your licence is seen only by the LIVO team and you.</p>
        </div>
      }
    >
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <InlineError>{formError}</InlineError>
        <Field label="Organization name" error={errors.name}>
          {(p) => <Input {...p} value={form.name} onChange={set('name')} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" error={errors.email}>
            {(p) => <Input {...p} type="email" autoComplete="email" value={form.email} onChange={set('email')} />}
          </Field>
          <Field label="Phone" error={errors.phone}>
            {(p) => <Input {...p} type="tel" value={form.phone} onChange={set('phone')} />}
          </Field>
        </div>
        <Field label="Password" error={errors.password} hint="At least 8 characters">
          {(p) => <Input {...p} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />}
        </Field>
        <Field label="About your work" error={errors.description} hint="Shown on your tasks. The task assistant may use it to answer volunteers.">
          {(p) => <Textarea {...p} value={form.description} onChange={set('description')} />}
        </Field>
        <Field label="Address" error={errors.location}>
          {(p) => <LocationPicker id={p.id} invalid={Boolean(errors.location)} value={location} onChange={setLocation} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Licence number" error={errors.licenseNumber}>
            {(p) => <Input {...p} value={form.licenseNumber} onChange={set('licenseNumber')} />}
          </Field>
          <Field label="Website or page" optional error={errors.websiteUrl}>
            {(p) => <Input {...p} type="url" placeholder="https://" value={form.websiteUrl} onChange={set('websiteUrl')} />}
          </Field>
        </div>
        <Field label="Licence document" error={errors.license}>
          {(p) => <FileDrop id={p.id} file={license} onChange={setLicense} accept=".jpg,.jpeg,.png,.pdf" label="Upload your licence" invalid={Boolean(errors.license)} />}
        </Field>
        <Button type="submit" size="lg" loading={loading}>
          Submit for review
        </Button>
        <p className="text-center text-sm text-muted">
          Want to volunteer instead?{' '}
          <Link to="/register/volunteer" className="font-semibold text-forest-700 hover:underline">
            Create a volunteer account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
