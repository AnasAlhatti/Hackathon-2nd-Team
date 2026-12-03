// The JWT lives in localStorage. Signing out = deleting it (docs/api.md §2).
const KEY = 'livo.token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function setToken(token: string) {
  try {
    localStorage.setItem(KEY, token)
  } catch {
    /* storage unavailable: session-only */
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export const SIGNED_OUT_EVENT = 'livo:signed-out'
