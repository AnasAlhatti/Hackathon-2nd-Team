import type { TaskSummary } from '@volunteer-hours/shared'
import { AdvancedMarker, APIProvider, Map as GoogleMap, useMap } from '@vis.gl/react-google-maps'
import { LocateFixed, MapPin } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { env, hasGoogleMaps } from '../../config/env.ts'
import { cn } from '../../lib/cn.ts'
import { formatRelativeDay, formatTime } from '../../lib/format.ts'
import type { LatLng } from '../../lib/geo.ts'
import { categoryMeta } from './meta.tsx'

type TaskMapProps = {
  tasks: TaskSummary[]
  activeId?: string | null
  onSelect?: (id: string) => void
  center: LatLng
  me?: LatLng | null
  className?: string
}

/**
 * Map of tasks. Uses Google Maps when VITE_GOOGLE_MAPS_API_KEY is set,
 * otherwise a clearly-labelled demo map that plots the same coordinates.
 */
export function TaskMap(props: TaskMapProps) {
  return hasGoogleMaps ? <GoogleTaskMap {...props} /> : <DemoTaskMap {...props} />
}

function MarkerPin({ task, active }: { task: TaskSummary; active: boolean }) {
  const meta = categoryMeta(task.category)
  const Icon = meta.icon
  return (
    <span className={cn('relative flex flex-col items-center transition duration-200', active && 'z-10 scale-110')}>
      <span
        className={cn(
          'flex items-center gap-1.5 rounded-full border-2 px-2 py-1 text-xs font-bold shadow-lift transition',
          active ? 'border-white bg-forest-700 text-white' : 'border-white bg-white text-forest-800',
        )}
      >
        <span className={cn('flex size-5 items-center justify-center rounded-full', active ? 'bg-white/15 text-coral-400' : cn(meta.tint, meta.ink))}>
          <Icon className="size-3" />
        </span>
        {formatTime(task.startsAt)}
      </span>
      <span className={cn('-mt-1 size-2.5 rotate-45 border-b-2 border-e-2 border-white', active ? 'bg-forest-700' : 'bg-white')} />
    </span>
  )
}

function GoogleTaskMap({ tasks, activeId, onSelect, center, me, className }: TaskMapProps) {
  return (
    <APIProvider apiKey={env.mapsKey}>
      <div className={cn('overflow-hidden rounded-panel', className)}>
        <GoogleMap
          mapId={env.mapId}
          defaultCenter={center}
          defaultZoom={12}
          gestureHandling="greedy"
          disableDefaultUI
          zoomControl
          style={{ width: '100%', height: '100%' }}
        >
          <Recenter center={center} />
          {tasks.map((task) => (
            <AdvancedMarker
              key={task.id}
              position={{ lat: task.location.lat, lng: task.location.lng }}
              onClick={() => onSelect?.(task.id)}
              zIndex={task.id === activeId ? 10 : 1}
              title={task.title}
            >
              <MarkerPin task={task} active={task.id === activeId} />
            </AdvancedMarker>
          ))}
          {me && (
            <AdvancedMarker position={me} title="You are here">
              <span className="block size-4 animate-pulse-ring rounded-full border-[3px] border-white bg-coral-500 shadow-lift" />
            </AdvancedMarker>
          )}
        </GoogleMap>
      </div>
    </APIProvider>
  )
}

function Recenter({ center }: { center: LatLng }) {
  const map = useMap()
  useEffect(() => {
    map?.panTo(center)
  }, [map, center])
  return null
}

/** Equirectangular projection of the points into the box, with padding. */
function useProjection(points: LatLng[]) {
  return useMemo(() => {
    const lats = points.map((p) => p.lat)
    const lngs = points.map((p) => p.lng)
    let minLat = Math.min(...lats)
    let maxLat = Math.max(...lats)
    let minLng = Math.min(...lngs)
    let maxLng = Math.max(...lngs)
    if (!points.length) {
      minLat = 31.7
      maxLat = 32
      minLng = 35.1
      maxLng = 35.3
    }
    const padLat = Math.max(0.01, (maxLat - minLat) * 0.12)
    const padLng = Math.max(0.01, (maxLng - minLng) * 0.12)
    minLat -= padLat
    maxLat += padLat
    minLng -= padLng
    maxLng += padLng
    return (p: LatLng) => ({
      left: `${((p.lng - minLng) / (maxLng - minLng)) * 100}%`,
      top: `${((maxLat - p.lat) / (maxLat - minLat)) * 100}%`,
    })
  }, [points])
}

function DemoTaskMap({ tasks, activeId, onSelect, me, className }: TaskMapProps) {
  const points = useMemo(() => [...tasks.map((t) => t.location), ...(me ? [me] : [])], [tasks, me])
  const project = useProjection(points)
  return (
    <div className={cn('relative overflow-hidden rounded-panel border border-line bg-[#eef3ec]', className)} role="region" aria-label="Map of tasks">
      {/* Stylised streets and parks; positions of the pins are real coordinates. */}
      <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 400 400" aria-hidden="true">
        <defs>
          <pattern id="blocks" width="40" height="40" patternUnits="userSpaceOnUse">
            <rect width="40" height="40" fill="#eef3ec" />
            <rect x="3" y="3" width="34" height="34" rx="4" fill="#e5ece2" />
          </pattern>
        </defs>
        <rect width="400" height="400" fill="url(#blocks)" />
        <path d="M-10 120 C 80 100, 160 160, 240 130 S 360 80, 420 110" stroke="#fff" strokeWidth="10" fill="none" />
        <path d="M60 -10 C 90 90, 70 200, 130 260 S 180 360, 170 420" stroke="#fff" strokeWidth="9" fill="none" />
        <path d="M-10 300 C 100 280, 220 330, 420 290" stroke="#fff" strokeWidth="8" fill="none" />
        <path d="M290 -10 C 270 100, 330 210, 300 420" stroke="#fff" strokeWidth="7" fill="none" />
        <ellipse cx="320" cy="210" rx="46" ry="30" fill="#d3e6d4" />
        <ellipse cx="90" cy="340" rx="36" ry="22" fill="#d3e6d4" />
        <path d="M200 -10 C 210 120, 180 240, 230 420" stroke="#cfe0ea" strokeWidth="12" fill="none" opacity="0.7" />
      </svg>
      {tasks.map((task) => (
        <button
          key={task.id}
          type="button"
          onClick={() => onSelect?.(task.id)}
          className="absolute -translate-x-1/2 -translate-y-full focus-visible:outline-offset-4"
          style={{ ...project(task.location), zIndex: task.id === activeId ? 20 : 10 }}
          aria-label={`${task.title}, ${formatRelativeDay(task.startsAt)} at ${formatTime(task.startsAt)}`}
          aria-pressed={task.id === activeId}
        >
          <MarkerPin task={task} active={task.id === activeId} />
        </button>
      ))}
      {me && (
        <span className="absolute -translate-x-1/2 -translate-y-1/2" style={project(me)} title="You are here">
          <span className="block size-4 animate-pulse-ring rounded-full border-[3px] border-white bg-coral-500 shadow-lift" />
        </span>
      )}
      <div className="absolute start-3 bottom-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-muted shadow-soft backdrop-blur">
        <MapPin className="size-3.5 text-forest-600" />
        Demo map · add a Google Maps key for the live map
      </div>
    </div>
  )
}

export function MiniMap({ location, className }: { location: LatLng; className?: string }) {
  if (hasGoogleMaps) {
    return (
      <APIProvider apiKey={env.mapsKey}>
        <div className={cn('overflow-hidden rounded-card', className)}>
          <GoogleMap mapId={env.mapId} center={location} defaultZoom={15} disableDefaultUI gestureHandling="cooperative" style={{ width: '100%', height: '100%' }}>
            <AdvancedMarker position={location} />
          </GoogleMap>
        </div>
      </APIProvider>
    )
  }
  return (
    <div className={cn('relative overflow-hidden rounded-card border border-line bg-[#eef3ec]', className)} aria-hidden="true">
      <svg className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 240">
        <rect width="400" height="240" fill="#eef3ec" />
        <path d="M-10 90 C 100 70, 220 130, 410 100" stroke="#fff" strokeWidth="12" fill="none" />
        <path d="M150 -10 C 170 80, 130 160, 180 250" stroke="#fff" strokeWidth="10" fill="none" />
        <path d="M-10 190 C 120 170, 260 220, 410 180" stroke="#fff" strokeWidth="8" fill="none" />
        <ellipse cx="320" cy="60" rx="50" ry="26" fill="#d3e6d4" />
      </svg>
      <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-full flex-col items-center">
        <span className="flex size-10 items-center justify-center rounded-full border-4 border-white bg-forest-700 text-white shadow-lift">
          <LocateFixed className="size-4" />
        </span>
        <span className="-mt-1.5 size-3 rotate-45 bg-forest-700" />
      </span>
    </div>
  )
}
