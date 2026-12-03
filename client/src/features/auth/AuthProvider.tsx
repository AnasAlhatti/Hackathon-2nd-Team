import type { AuthResponse, SessionUser } from '@volunteer-hours/shared'
import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isApiError } from '../../lib/api.ts'
import { authApi } from '../../lib/endpoints.ts'
import { clearToken, getToken, setToken, SIGNED_OUT_EVENT } from '../../lib/token.ts'

type AuthContextValue = {
  user: SessionUser | null
  /** False until the stored token has been checked with GET /auth/me. */
  ready: boolean
  signIn: (response: AuthResponse) => void
  signOut: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [ready, setReady] = useState(() => !getToken())

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null)
      setReady(true)
      return
    }
    try {
      const { user: me } = await authApi.me()
      setUser(me)
    } catch (error) {
      if (isApiError(error, 'UNAUTHENTICATED')) {
        clearToken()
        setUser(null)
      }
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const onSignedOut = () => {
      setUser(null)
      queryClient.clear()
    }
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut)
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut)
  }, [refresh, queryClient])

  const signIn = useCallback(
    (response: AuthResponse) => {
      queryClient.clear()
      setToken(response.token)
      setUser(response.user)
      setReady(true)
    },
    [queryClient],
  )

  const signOut = useCallback(() => {
    clearToken()
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  const value = useMemo(() => ({ user, ready, signIn, signOut, refresh }), [user, ready, signIn, signOut, refresh])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/** Where each role lands after signing in. */
// eslint-disable-next-line react/only-export-components
export function homeFor(user: SessionUser | null) {
  if (!user) return '/'
  if (user.role === 'ADMIN') return '/admin'
  if (user.role === 'ORGANIZATION') return user.organizationStatus === 'APPROVED' ? '/org' : '/org/status'
  return '/volunteer'
}
