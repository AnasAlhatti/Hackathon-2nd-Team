/**
 * Frontend configuration. Everything here is public (it ships to the browser).
 *
 * VITE_API_MODE
 *   "real" (default) – requests go to the Express backend (VITE_API_BASE_URL).
 *   "mock"           – requests are answered by the in-browser mock server in
 *                      src/mocks/. No backend needed.
 */
const mode = import.meta.env.VITE_API_MODE || 'real'

export const env = {
  useMocks: mode !== 'real',
  apiBase: import.meta.env.VITE_API_BASE_URL || '/api',
  mapsKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '',
  /** Map ID needed by Google advanced markers. Not a secret. */
  mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
} as const

export const hasGoogleMaps = env.mapsKey.length > 0
