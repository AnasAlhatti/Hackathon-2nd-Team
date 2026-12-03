import type { Location } from '@volunteer-hours/shared'
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps'
import { Check, MapPin, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { env, hasGoogleMaps } from '../../config/env.ts'
import { cn } from '../../lib/cn.ts'
import { DEMO_PLACE_LIST } from '../../lib/places.ts'
import { controlClass } from '../ui/Field.tsx'
import { MiniMap } from './TaskMap.tsx'

type Props = {
  value: Location | null
  onChange: (location: Location) => void
  id?: string
  invalid?: boolean
  showMap?: boolean
  placeholder?: string
}

type Suggestion = { key: string; title: string; subtitle?: string; pick: () => Promise<Location | null> }

/**
 * Address search. With a Google Maps key: Places (New) autocomplete, saving
 * address, lat, lng and place_id (scenario §8). Without a key: demo places.
 */
export function LocationPicker(props: Props) {
  if (hasGoogleMaps) {
    return (
      <APIProvider apiKey={env.mapsKey}>
        <GoogleLocationPicker {...props} />
      </APIProvider>
    )
  }
  return <PickerUi {...props} useSuggestions={useDemoSuggestions} />
}

function GoogleLocationPicker(props: Props) {
  return <PickerUi {...props} useSuggestions={useGoogleSuggestions} />
}

function useDemoSuggestions(query: string): { items: Suggestion[]; loading: boolean } {
  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return DEMO_PLACE_LIST.filter((p) => !q || p.address.toLowerCase().includes(q)).map((p) => ({
      key: p.address,
      title: p.address.split(',')[0],
      subtitle: p.address.split(',').slice(1).join(',').trim(),
      pick: async () => p,
    }))
  }, [query])
  return { items, loading: false }
}

function useGoogleSuggestions(query: string): { items: Suggestion[]; loading: boolean } {
  const places = useMapsLibrary('places')
  const [items, setItems] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(false)
  const token = useMemo(() => (places ? new places.AutocompleteSessionToken() : undefined), [places])

  useEffect(() => {
    if (!places || query.trim().length < 3) {
      setItems([])
      return
    }
    let cancelled = false
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({ input: query, sessionToken: token })
        if (cancelled) return
        setItems(
          suggestions
            .filter((s) => s.placePrediction)
            .map((s) => {
              const p = s.placePrediction!
              return {
                key: p.placeId,
                title: p.mainText?.text ?? p.text.text,
                subtitle: p.secondaryText?.text,
                pick: async () => {
                  const place = p.toPlace()
                  await place.fetchFields({ fields: ['formattedAddress', 'location', 'id'] })
                  if (!place.location) return null
                  return {
                    address: place.formattedAddress ?? p.text.text,
                    lat: place.location.lat(),
                    lng: place.location.lng(),
                    placeId: place.id,
                  }
                },
              }
            }),
        )
      } catch {
        if (!cancelled) setItems([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [places, query, token])

  return { items, loading }
}

function PickerUi({
  value,
  onChange,
  id,
  invalid,
  showMap = true,
  placeholder = 'Search for an address',
  useSuggestions,
}: Props & { useSuggestions: (q: string) => { items: Suggestion[]; loading: boolean } }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const { items, loading } = useSuggestions(query)
  const listId = useId()
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const choose = async (s: Suggestion) => {
    const loc = await s.pick()
    if (loc) {
      onChange(loc)
      setQuery('')
      setOpen(false)
    }
  }

  return (
    <div className="flex flex-col gap-3" ref={boxRef}>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={invalid || undefined}
          className={cn(controlClass, 'h-11 ps-10')}
          placeholder={value ? value.address : placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setHighlight(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setHighlight((h) => Math.min(h + 1, items.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setHighlight((h) => Math.max(h - 1, 0))
            } else if (e.key === 'Enter' && open && items[highlight]) {
              e.preventDefault()
              void choose(items[highlight])
            } else if (e.key === 'Escape') setOpen(false)
          }}
        />
        {open && (items.length > 0 || loading) && (
          <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-lift">
            {loading && <li className="px-3 py-2 text-sm text-muted">Searching…</li>}
            {items.map((s, i) => (
              <li key={s.key} role="option" aria-selected={i === highlight}>
                <button
                  type="button"
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => void choose(s)}
                  className={cn('flex w-full items-start gap-3 rounded-xl px-3 py-2 text-start', i === highlight && 'bg-sage-50')}
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-forest-600" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{s.title}</span>
                    {s.subtitle && <span className="block truncate text-xs text-muted">{s.subtitle}</span>}
                  </span>
                  {value?.address === s.key && <Check className="ms-auto size-4 text-leaf-500" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {value && (
        <div className="flex items-center gap-2 rounded-xl bg-sage-50 px-3 py-2 text-sm text-forest-700">
          <MapPin className="size-4 shrink-0" />
          <span className="truncate font-medium">{value.address}</span>
        </div>
      )}
      {value && showMap && <MiniMap location={value} className="h-36" />}
      {!hasGoogleMaps && <p className="text-xs text-muted">Demo places are listed until a Google Maps key is added.</p>}
    </div>
  )
}
