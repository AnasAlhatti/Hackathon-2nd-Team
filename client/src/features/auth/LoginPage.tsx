import { loginSchema } from '@volunteer-hours/shared'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button.tsx'
import { Field, Input } from '../../components/ui/Field.tsx'
import { InlineError } from '../../components/ui/States.tsx'
import { env } from '../../config/env.ts'
import { authApi } from '../../lib/endpoints.ts'
import { errorMessage, issuesToFields } from '../../lib/errors.ts'
import { homeFor, useAuth } from './AuthProvider.tsx'
import { AuthShell } from './AuthShell.tsx'

export default function LoginPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={homeFor(user)} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setErrors(issuesToFields(parsed.error.issues))
      return
    }
    setErrors({})
    setLoading(true)
    try {
      const res = await authApi.login(parsed.data)
      signIn(res)
      const next = params.get('next')
      navigate(next && next.startsWith('/') ? next : homeFor(res.user), { replace: true })
    } catch (error) {
      setFormError(errorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          One sign-in for volunteers, organizations and admins. New here?{' '}
          <Link to="/register" className="font-semibold text-forest-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <InlineError>{formError}</InlineError>
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />}
        </Field>
        <Field label="Password" error={errors.password}>
          {(p) => (
            <div className="relative">
              <Input {...p} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pe-11" />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute end-1 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:text-ink"
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          )}
        </Field>
        <Button type="submit" size="lg" loading={loading} icon={<LogIn className="size-5" />}>
          Sign in
        </Button>
        {env.useMocks && (
          <p className="rounded-xl bg-sage-50 px-4 py-3 text-sm text-forest-700">
            Demo mode: open the <span className="font-semibold">Demo</span> button at the bottom left to sign in with a demo account.
          </p>
        )}
      </form>
    </AuthShell>
  )
}
