import type { Location } from '@volunteer-hours/shared'

/**
 * Places offered by the location picker when Google Maps is not configured
 * (no VITE_GOOGLE_MAPS_API_KEY). With a key, Google Places suggestions are used.
 */
export const DEMO_PLACES = {
  manara: { address: 'Al-Manara Square, Ramallah', lat: 31.9038, lng: 35.2042, placeId: null },
  bireh: { address: 'Al-Quds Street, Al-Bireh', lat: 31.9089, lng: 35.2177, placeId: null },
  masyoun: { address: 'Al-Masyoun, Ramallah', lat: 31.8983, lng: 35.1932, placeId: null },
  tireh: { address: 'Al-Tireh, Ramallah', lat: 31.9112, lng: 35.1868, placeId: null },
  ersal: { address: 'Ersal Street, Ramallah', lat: 31.9065, lng: 35.2001, placeId: null },
  birzeit: { address: 'Old Town, Birzeit', lat: 31.9716, lng: 35.1953, placeId: null },
  beitunia: { address: 'Main Street, Beitunia', lat: 31.8963, lng: 35.1667, placeId: null },
  beitHanina: { address: 'Beit Hanina, Jerusalem', lat: 31.8296, lng: 35.2196, placeId: null },
  oldCity: { address: 'Old City, Jerusalem', lat: 31.7767, lng: 35.2345, placeId: null },
  bethlehem: { address: 'Manger Square, Bethlehem', lat: 31.7043, lng: 35.2075, placeId: null },
} satisfies Record<string, Location>

export const DEMO_PLACE_LIST: Location[] = Object.values(DEMO_PLACES)
