import type { TaskCategory } from '@volunteer-hours/shared'
import { ArrowDownUp, List, LocateFixed, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CATEGORIES } from '../../components/shared/meta.tsx'
import { TaskCard, TaskCardSkeleton } from '../../components/shared/TaskCard.tsx'
import { TaskMap } from '../../components/shared/TaskMap.tsx'
import { Chip } from '../../components/ui/Chip.tsx'
import { Checkbox } from '../../components/ui/Field.tsx'
import { EmptyState, ErrorState } from '../../components/ui/States.tsx'
import { cn } from '../../lib/cn.ts'
import { DEFAULT_CENTER, distanceKm, getCurrentPosition, type LatLng } from '../../lib/geo.ts'
import { useTasks, useVolunteerProfile } from '../../lib/queries.ts'
import { useAuth } from '../auth/AuthProvider.tsx'
import { applyFilters, DEFAULT_FILTERS, DISTANCE_OPTIONS, TIME_OPTIONS, WHEN_OPTIONS, type TaskFilters } from './taskFilters.ts'

const isCategory = (v: string | null): v is TaskCategory => CATEGORIES.some((c) => c.value === v)

export default function ExplorePage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [filters, setFilters] = useState<TaskFilters>(() => ({
    ...DEFAULT_FILTERS,
    category: isCategory(params.get('category')) ? (params.get('category') as TaskCategory) : 'ALL',
    maxHours: params.get('hours') ? Number(params.get('hours')) : null,
  }))
  const [sort, setSort] = useState<'soonest' | 'nearest'>('soonest')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [drawer, setDrawer] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [me, setMe] = useState<LatLng | null>(null)
  const [locating, setLocating] = useState(true)
  const listRef = useRef<HTMLDivElement>(null)

  // Category is filtered by the API (GET /tasks?category=); the rest locally.
  const { data, isLoading, error, refetch } = useTasks(filters.category === 'ALL' ? undefined : filters.category)
  const profile = useVolunteerProfile(user?.role === 'VOLUNTEER')

  // Current position is asked for and never stored; fallback: the volunteer’s saved location.
  useEffect(() => {
    let cancelled = false
    void getCurrentPosition().then((pos) => {
      if (cancelled) return
      setMe(pos)
      setLocating(false)
    })
    return () => {
      cancelled = true
    }
  }, [])
  const profileLocation = profile.data?.location
  const origin = useMemo<LatLng | null>(
    () => me ?? (profileLocation ? { lat: profileLocation.lat, lng: profileLocation.lng } : null),
    [me, profileLocation],
  )

  useEffect(() => {
    const next = new URLSearchParams()
    if (filters.category !== 'ALL') next.set('category', filters.category)
    if (filters.maxHours) next.set('hours', String(filters.maxHours))
    setParams(next, { replace: true })
  }, [filters.category, filters.maxHours, setParams])

  const tasks = useMemo(() => {
    const list = applyFilters(data?.items ?? [], filters, origin)
    const withDistance = list.map((t) => ({ task: t, km: origin ? distanceKm(origin, t.location) : null }))
    if (sort === 'nearest' && origin) withDistance.sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
    return withDistance
  }, [data, filters, origin, sort])

  const center = useMemo(() => origin ?? (tasks[0] ? { lat: tasks[0].task.location.lat, lng: tasks[0].task.location.lng } : DEFAULT_CENTER), [origin, tasks])

  const selectFromMap = (id: string) => {
    setActiveId(id)
    if (view === 'map') return
    listRef.current?.querySelector(`[data-task="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const activeCount =
    (filters.maxHours !== null ? 1 : 0) + (filters.when !== 'any' ? 1 : 0) + (filters.maxKm !== null ? 1 : 0) + (filters.openOnly ? 1 : 0)
  const update = (patch: Partial<TaskFilters>) => setFilters((f) => ({ ...f, ...patch }))

  const filterControls = (
    <div className="grid gap-6">
      <FilterGroup label="Time you have">
        {TIME_OPTIONS.map((o) => (
          <Chip key={o.label} active={filters.maxHours === o.value} onClick={() => update({ maxHours: o.value })}>
            {o.label}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="When">
        {WHEN_OPTIONS.map((o) => (
          <Chip key={o.value} active={filters.when === o.value} onClick={() => update({ when: o.value })}>
            {o.label}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Distance">
        {DISTANCE_OPTIONS.map((o) => (
          <Chip key={o.label} active={filters.maxKm === o.value} onClick={() => update({ maxKm: o.value })} disabled={!origin && o.value !== null}>
            {o.label}
          </Chip>
        ))}
        {!origin && <p className="w-full text-xs text-muted">Allow location access or sign in to filter by distance.</p>}
      </FilterGroup>
      <Checkbox label="Only tasks with open seats" checked={filters.openOnly} onChange={(e) => update({ openOnly: e.target.checked })} />
    </div>
  )

  return (
    <div className="flex flex-col">
      {/* Sticky search and filters */}
      <div className="sticky top-[72px] z-30 border-b border-line bg-cream/95 backdrop-blur-xl">
        <div className="wrap flex flex-col gap-3 py-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={filters.q}
                onChange={(e) => update({ q: e.target.value })}
                placeholder="Search tasks, organizations or places"
                aria-label="Search tasks"
                className="h-12 w-full rounded-full border border-line bg-white ps-11 pe-4 text-[15px] shadow-soft outline-none transition focus:border-forest-500 focus:ring-4 focus:ring-sage-200"
              />
            </div>
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="relative inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink shadow-soft transition hover:border-sage-300"
            >
              <SlidersHorizontal className="size-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeCount > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-forest-700 text-[11px] text-white">{activeCount}</span>}
            </button>
          </div>
          <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1" role="group" aria-label="Category">
            <Chip active={filters.category === 'ALL'} onClick={() => update({ category: 'ALL' })}>
              All causes
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c.value} active={filters.category === c.value} onClick={() => update({ category: c.value })} icon={<c.icon className="size-4" />}>
                {c.label}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      <div className="wrap grid gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-8">
        {/* List */}
        <div ref={listRef} className={cn('min-w-0', view === 'map' && 'hidden lg:block')}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted" aria-live="polite">
              {isLoading ? 'Loading tasks…' : `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} available`}
            </p>
            <button
              type="button"
              onClick={() => setSort((s) => (s === 'soonest' ? 'nearest' : 'soonest'))}
              disabled={!origin}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-forest-700 transition hover:bg-sage-100 disabled:opacity-50"
              title={origin ? undefined : 'Location needed'}
            >
              <ArrowDownUp className="size-4" /> {sort === 'soonest' ? 'Soonest first' : 'Nearest first'}
            </button>
          </div>
          {error ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : isLoading ? (
            <div className="stagger grid gap-4 xl:grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <TaskCardSkeleton key={i} />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={<Search className="size-6" />}
              title="No tasks match your filters"
              body="Try another day, a longer time or a different cause."
              action={
                <button type="button" onClick={() => setFilters(DEFAULT_FILTERS)} className="font-semibold text-forest-700 hover:underline">
                  Clear all filters
                </button>
              }
            />
          ) : (
            <div className="stagger grid gap-4 xl:grid-cols-2">
              {tasks.map(({ task, km }) => (
                <div key={task.id} data-task={task.id}>
                  <TaskCard task={task} distanceKm={km} active={activeId === task.id} onHover={setActiveId} className="h-full" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Map */}
        <div className={cn('lg:sticky lg:top-[200px] lg:h-[calc(100dvh-232px)]', view === 'list' && 'hidden lg:block')}>
          <div className="relative h-[calc(100dvh-260px)] min-h-[420px] lg:h-full">
            <TaskMap tasks={tasks.map((t) => t.task)} activeId={activeId} onSelect={selectFromMap} center={center} me={me} className="size-full" />
            {locating && (
              <span className="absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-muted shadow-soft">
                <LocateFixed className="size-3.5 animate-pulse" /> Finding your location…
              </span>
            )}
            {view === 'map' && activeId && (
              <div className="absolute inset-x-3 bottom-3 lg:hidden">
                {tasks
                  .filter((t) => t.task.id === activeId)
                  .map(({ task, km }) => (
                    <TaskCard key={task.id} task={task} distanceKm={km} />
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile list/map toggle */}
      <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center lg:hidden">
        <button
          type="button"
          onClick={() => setView((v) => (v === 'list' ? 'map' : 'list'))}
          className="inline-flex items-center gap-2 rounded-full bg-forest-800 px-5 py-3 text-sm font-semibold text-white shadow-float"
        >
          {view === 'list' ? (
            <>
              <MapIcon className="size-4" /> Show map
            </>
          ) : (
            <>
              <List className="size-4" /> Show list
            </>
          )}
        </button>
      </div>

      {/* Filters drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" className="absolute inset-0 bg-forest-950/40" onClick={() => setDrawer(false)} aria-label="Close filters" />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] animate-rise overflow-y-auto rounded-t-[2rem] bg-white p-6 shadow-float sm:inset-x-auto sm:inset-y-0 sm:end-0 sm:w-[26rem] sm:rounded-none sm:rounded-s-[2rem]">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-ink">Filters</h2>
              <button type="button" onClick={() => setDrawer(false)} className="rounded-full p-2 text-muted hover:bg-sage-100" aria-label="Close filters">
                <X className="size-5" />
              </button>
            </div>
            {filterControls}
            <div className="mt-8 flex gap-3">
              <button type="button" onClick={() => setFilters((f) => ({ ...DEFAULT_FILTERS, q: f.q, category: f.category }))} className="h-11 flex-1 rounded-full border border-line font-semibold text-ink hover:bg-sage-50">
                Reset
              </button>
              <button type="button" onClick={() => setDrawer(false)} className="h-11 flex-1 rounded-full bg-forest-700 font-semibold text-white hover:bg-forest-600">
                Show {tasks.length} tasks
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-bold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}
