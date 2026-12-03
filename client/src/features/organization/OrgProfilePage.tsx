import { updateOrganizationSchema, type Location, type Organization, type UpdateOrganization } from '@volunteer-hours/shared'
import { Building2, Camera, Lock, ShieldAlert } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { checkLocalFile, FileDrop } from '../../components/shared/FileDrop.tsx'
import { LicenseViewer } from '../../components/shared/LicenseViewer.tsx'
import { LocationPicker } from '../../components/shared/LocationPicker.tsx'
import { OrganizationStatusPill } from '../../components/shared/meta.tsx'
import { Button, ButtonLink } from '../../components/ui/Button.tsx'
import { Field, Input, Textarea } from '../../components/ui/Field.tsx'
import { Card, PageHeader } from '../../components/ui/Misc.tsx'
import { ErrorState, InlineError, PageLoader } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { isApiError } from '../../lib/api.ts'
import { organizationApi } from '../../lib/endpoints.ts'
import { fieldErrors, issuesToFields } from '../../lib/errors.ts'
import { useAction, useOrganization } from '../../lib/queries.ts'
import { useAuth } from '../auth/AuthProvider.tsx'

export default function OrgProfilePage() {
  const { data, isLoading, error, refetch } = useOrganization()
  if (isLoading) return <PageLoader />
  if (error || !data) return <ErrorState error={error} onRetry={() => void refetch()} />
  return <OrgProfileForm key={data.status} org={data} />
}

const withProtocol = (url: string) => (url && !/^https?:\/\//i.test(url) ? `https://${url}` : url)

function OrgProfileForm({ org }: { org: Organization }) {
  const { refresh } = useAuth()
  const toast = useToast()
  const suspended = org.status === 'SUSPENDED'
  const licenseLocked = org.status === 'APPROVED' || suspended
  const [form, setForm] = useState({ name: org.name, phone: org.phone, description: org.description, licenseNumber: org.licenseNumber, websiteUrl: org.websiteUrl ?? '' })
  const [location, setLocation] = useState<Location>(org.location)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [licence, setLicence] = useState<File | null>(null)
  const [licenceError, setLicenceError] = useState<string | null>(null)
  const logoRef = useRef<HTMLInputElement>(null)

  const save = useAction(organizationApi.update, { success: 'Organization details saved', onSuccess: () => void refresh() })
  const uploadLogo = useAction(organizationApi.uploadLogo, { success: 'Logo updated' })
  const uploadLicence = useAction(organizationApi.uploadLicense, { success: 'Licence uploaded', onSuccess: () => setLicence(null) })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: UpdateOrganization = {
      name: form.name,
      phone: form.phone,
      description: form.description,
      websiteUrl: form.websiteUrl.trim() ? withProtocol(form.websiteUrl.trim()) : null,
      location,
      ...(licenseLocked ? {} : { licenseNumber: form.licenseNumber }),
    }
    const original: Record<string, unknown> = { ...org }
    const changes = Object.fromEntries(Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(original[k])))
    if (Object.keys(changes).length === 0) {
      toast.show('info', 'Nothing has changed')
      return
    }
    const parsed = updateOrganizationSchema.safeParse(changes)
    if (!parsed.success) {
      setErrors(issuesToFields(parsed.error.issues))
      return
    }
    setErrors({})
    save.mutate(parsed.data, {
      onError: (err) => {
        if (isApiError(err, 'FIELD_LOCKED')) setErrors({ licenseNumber: 'The licence number cannot change after approval.' })
        else setErrors(fieldErrors(err))
      },
    })
  }

  return (
    <>
      <PageHeader
        title="Organization profile"
        description="Volunteers see your name, logo, description and website on every task."
        eyebrow={<OrganizationStatusPill status={org.status} />}
        actions={org.status !== 'APPROVED' ? <ButtonLink to="/org/status" variant="secondary">View status</ButtonLink> : undefined}
      />

      {suspended && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-coral-100 bg-coral-50 p-4 text-sm text-coral-700">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          <p>Your organization is suspended, so its details cannot be edited.{org.statusReason && <span className="block text-ink">Reason: {org.statusReason}</span>}</p>
        </div>
      )}

      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="grid content-start gap-6">
          <Card className="flex flex-col items-center p-6 text-center">
            <div className="relative">
              {org.logoUrl ? (
                <img src={org.logoUrl} alt="" className="size-28 rounded-3xl border border-line bg-white object-cover" />
              ) : (
                <span className="flex size-28 items-center justify-center rounded-3xl bg-sage-100 text-forest-700">
                  <Building2 className="size-10" />
                </span>
              )}
              {!suspended && (
                <button
                  type="button"
                  onClick={() => logoRef.current?.click()}
                  className="absolute -end-2 -bottom-2 flex size-10 items-center justify-center rounded-full border-4 border-white bg-forest-700 text-white transition hover:bg-forest-600"
                  aria-label="Change logo"
                >
                  <Camera className="size-4" />
                </button>
              )}
              <input
                ref={logoRef}
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  const err = checkLocalFile(file, true)
                  if (err) toast.show('error', err)
                  else uploadLogo.mutate(file)
                }}
              />
            </div>
            <p className="mt-4 font-display text-lg font-bold text-ink">{org.name}</p>
            <p className="text-sm text-muted">{org.email}</p>
            <p className="mt-3 text-xs text-muted">Logo: JPG or PNG, up to 5 MB. It appears on your tasks.</p>
          </Card>

          <Card className="grid gap-3 p-5">
            <h2 className="font-bold text-ink">Licence</h2>
            <p className="text-sm text-muted">{org.hasLicenseFile ? 'Only you and the LIVO team can see it.' : 'No licence uploaded yet.'}</p>
            {org.hasLicenseFile && <LicenseViewer organizationId={org.id} name={org.name} />}
            {!suspended && (
              <>
                <FileDrop
                  id="licence-replace"
                  file={licence}
                  accept="image/jpeg,image/png,application/pdf"
                  label={org.hasLicenseFile ? 'Replace licence file' : 'Upload licence file'}
                  invalid={Boolean(licenceError)}
                  onChange={(f) => {
                    setLicence(f)
                    setLicenceError(checkLocalFile(f))
                  }}
                />
                {licenceError && <InlineError>{licenceError}</InlineError>}
                {licence && !licenceError && (
                  <Button size="sm" loading={uploadLicence.isPending} onClick={() => uploadLicence.mutate(licence)}>
                    Upload
                  </Button>
                )}
              </>
            )}
          </Card>
        </div>

        <Card className="grid content-start gap-5 p-6">
          <fieldset disabled={suspended} className="grid gap-5 disabled:opacity-70">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Organization name" error={errors.name}>
                {(p) => <Input {...p} maxLength={150} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
              </Field>
              <Field label="Phone" error={errors.phone}>
                {(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Email" hint="Used to sign in. Contact the LIVO team to change it.">
                {(p) => <Input {...p} value={org.email} disabled />}
              </Field>
              <Field label="Website" optional error={errors.websiteUrl}>
                {(p) => <Input {...p} type="url" inputMode="url" placeholder="https://" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />}
              </Field>
            </div>
            <Field label="About your organization" error={errors.description} hint={`${form.description.length} / 2000`}>
              {(p) => <Textarea {...p} rows={5} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />}
            </Field>
            <Field label="Licence number" error={errors.licenseNumber} hint={licenseLocked ? 'Locked after approval.' : 'As shown on your registration certificate.'}>
              {(p) => (
                <div className="relative">
                  <Input {...p} value={form.licenseNumber} disabled={licenseLocked} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} className={licenseLocked ? 'pe-10' : undefined} />
                  {licenseLocked && <Lock className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />}
                </div>
              )}
            </Field>
            <Field label="Address" error={errors.location}>
              {(p) => <LocationPicker id={p.id} value={location} onChange={setLocation} />}
            </Field>
          </fieldset>
          {!suspended && (
            <div className="flex justify-end">
              <Button type="submit" loading={save.isPending}>
                Save changes
              </Button>
            </div>
          )}
        </Card>
      </form>
    </>
  )
}
