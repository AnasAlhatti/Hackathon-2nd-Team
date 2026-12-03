export type LatLng = { lat: number; lng: number }

/** Great-circle distance in kilometres. */
export function distanceKm(a: LatLng, b: LatLng) {
  const R = 6371
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatDistance(km: number) {
  if (km < 0.1) return "Very close"
  if (km < 1) return `${Math.round(km * 10) * 100} m away`
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km away`
}

/** Default centre when we know nothing about the user (Ramallah / Jerusalem area). */
export const DEFAULT_CENTER: LatLng = { lat: 31.86, lng: 35.21 }

/** Ask the browser for the current position. Never stored (scenario §5). */
export function getCurrentPosition(timeout = 6000): Promise<LatLng | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout, maximumAge: 300_000 },
    )
  })
}
