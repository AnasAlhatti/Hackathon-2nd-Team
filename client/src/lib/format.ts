// Dates come from the API as ISO 8601 and are shown in the viewer's local time.

const dayFmt = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' })
const longDayFmt = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' })
const fullFmt = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })

export const formatDay = (iso: string) => dayFmt.format(new Date(iso))
export const formatLongDay = (iso: string) => longDayFmt.format(new Date(iso))
export const formatTime = (iso: string) => timeFmt.format(new Date(iso))
export const formatFullDate = (iso: string) => fullFmt.format(new Date(iso))

export function formatTimeRange(startsAt: string, endsAt: string) {
  return `${formatTime(startsAt)} – ${formatTime(endsAt)}`
}

function startOfDay(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

/** "Today", "Tomorrow", or "Sat, Dec 6". */
export function formatRelativeDay(iso: string) {
  const diff = Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(new Date()).getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return formatDay(iso)
}

export function durationHours(startsAt: string, endsAt: string) {
  return Math.max(0, (Date.parse(endsAt) - Date.parse(startsAt)) / 3_600_000)
}

export function formatHours(hours: number) {
  if (hours === 0) return '0 h'
  const whole = Math.floor(hours)
  const minutes = Math.round((hours - whole) * 60)
  if (whole === 0) return `${minutes} min`
  return minutes ? `${whole} h ${minutes} min` : `${whole} h`
}

export function formatNumber(n: number, digits = 1) {
  return Number.isInteger(n) ? String(n) : n.toFixed(digits)
}

export function formatPercent(rate: number | null) {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`
}

export function timeAgo(iso: string) {
  const seconds = Math.round((Date.now() - Date.parse(iso)) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} d ago`
  return formatFullDate(iso)
}

/** "Starts in 2 h 10 min" / "In progress" / "Ended". */
export function startsIn(startsAt: string, endsAt: string) {
  const now = Date.now()
  if (now >= Date.parse(endsAt)) return 'Ended'
  if (now >= Date.parse(startsAt)) return 'In progress'
  const minutes = Math.round((Date.parse(startsAt) - now) / 60_000)
  if (minutes < 60) return `Starts in ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Starts in ${hours} h ${minutes % 60} min`
  return `Starts in ${Math.round(hours / 24)} days`
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

/** Combine a date input value and a time input value (local time) into ISO. */
export function toIso(date: string, time: string) {
  return new Date(`${date}T${time}`).toISOString()
}

/** Split ISO into local `YYYY-MM-DD` and `HH:mm` for inputs. */
export function fromIso(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function formatHourOfDay(hour: number) {
  const suffix = hour < 12 ? 'AM' : 'PM'
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${suffix}`
}
