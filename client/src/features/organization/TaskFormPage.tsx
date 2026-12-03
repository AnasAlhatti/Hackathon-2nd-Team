import {
  createTaskSchema,
  MAX_QUESTIONS,
  type CreateTask,
  type Location,
  type Organization,
  type QuestionType,
  type TaskCategory,
  type TaskDetail,
  type TaskSummary,
} from '@volunteer-hours/shared'
import { ArrowLeft, Lightbulb, Lock, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { LocationPicker } from '../../components/shared/LocationPicker.tsx'
import { CATEGORIES } from '../../components/shared/meta.tsx'
import { TaskCard } from '../../components/shared/TaskCard.tsx'
import { Button, ButtonLink } from '../../components/ui/Button.tsx'
import { Chip } from '../../components/ui/Chip.tsx'
import { Checkbox, Field, Input, Select, Textarea } from '../../components/ui/Field.tsx'
import { Card, PageHeader } from '../../components/ui/Misc.tsx'
import { ErrorState, InlineError, PageLoader } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { isApiError } from '../../lib/api.ts'
import { cn } from '../../lib/cn.ts'
import { taskApi } from '../../lib/endpoints.ts'
import { errorMessage, fieldErrors, issuesToFields } from '../../lib/errors.ts'
import { durationHours, formatHours, fromIso, toIso } from '../../lib/format.ts'
import { useAction, useOrganization, useTask } from '../../lib/queries.ts'
import { hasStarted } from './taskPhase.ts'

type QuestionDraft = { key: string; text: string; type: QuestionType; options: string[]; required: boolean }
type Draft = {
  title: string
  description: string
  category: TaskCategory | ''
  extraInfo: string
  date: string
  start: string
  end: string
  seats: string
  location: Location | null
  questions: QuestionDraft[]
}

/** Error keys that belong to a draft field, when they differ from its name. */
const ERROR_KEYS: Partial<Record<keyof Draft, string[]>> = {
  date: ['startsAt', 'endsAt'],
  start: ['startsAt', 'endsAt'],
  end: ['endsAt'],
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'SHORT_TEXT', label: 'Short answer' },
  { value: 'YES_NO', label: 'Yes or no' },
  { value: 'CHOICE', label: 'Multiple choice' },
]

const newKey = () => Math.random().toString(36).slice(2)

function emptyDraft(): Draft {
  const tomorrow = new Date(Date.now() + 86_400_000)
  return { title: '', description: '', category: '', extraInfo: '', date: fromIso(tomorrow.toISOString()).date, start: '10:00', end: '12:00', seats: '5', location: null, questions: [] }
}

function draftFrom(task: TaskDetail): Draft {
  const s = fromIso(task.startsAt)
  return {
    title: task.title,
    description: task.description,
    category: task.category,
    extraInfo: task.extraInfo ?? '',
    date: s.date,
    start: s.time,
    end: fromIso(task.endsAt).time,
    seats: String(task.seats),
    location: task.location,
    questions: task.questions.map((q) => ({ key: q.id, text: q.text, type: q.type, options: q.options, required: q.required })),
  }
}

function safeIso(date: string, time: string) {
  if (!date || !time) return null
  const d = new Date(`${date}T${time}`)
  return Number.isNaN(d.getTime()) ? null : toIso(date, time)
}

/** The form as the API body. Unparsable parts are left for the schema to report. */
function toBody(d: Draft) {
  return {
    title: d.title,
    description: d.description,
    category: d.category || undefined,
    extraInfo: d.extraInfo.trim() || null,
    location: d.location ?? undefined,
    startsAt: safeIso(d.date, d.start) ?? '',
    endsAt: safeIso(d.date, d.end) ?? '',
    seats: Number(d.seats),
    questions: d.questions.map((q) => ({
      text: q.text,
      type: q.type,
      options: q.type === 'CHOICE' ? q.options.map((o) => o.trim()).filter(Boolean) : [],
      required: q.required,
    })),
  }
}

function sameValue(key: keyof CreateTask, a: unknown, b: unknown) {
  if (key === 'startsAt' || key === 'endsAt') return Date.parse(String(a)) === Date.parse(String(b))
  return JSON.stringify(a) === JSON.stringify(b)
}

export default function TaskFormPage() {
  const { id } = useParams()
  const org = useOrganization()
  const task = useTask(id ?? '')

  if (!id) return org.data ? <TaskForm org={org.data} /> : org.error ? <ErrorState error={org.error} onRetry={() => void org.refetch()} /> : <PageLoader />
  if (task.isLoading || org.isLoading) return <PageLoader />
  if (task.error || !task.data || !org.data) return <ErrorState error={task.error ?? org.error} onRetry={() => void task.refetch()} />
  if (task.data.status !== 'PUBLISHED' || hasStarted(task.data)) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <Lock className="mx-auto size-8 text-muted" />
        <h1 className="mt-4 text-xl font-bold text-ink">This task can no longer be edited</h1>
        <p className="mt-2 text-muted">Tasks can be edited only before they start, and only while they are published.</p>
        <ButtonLink to={`/org/tasks/${id}`} className="mt-6">
          Back to the task
        </ButtonLink>
      </div>
    )
  }
  return <TaskForm org={org.data} task={task.data} />
}

function TaskForm({ org, task }: { org: Organization; task?: TaskDetail }) {
  const navigate = useNavigate()
  const toast = useToast()
  const initial = useMemo(() => (task ? draftFrom(task) : emptyDraft()), [task])
  const [d, setD] = useState<Draft>(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  // Bumped on every failed submit; the effect runs after the errors are on screen.
  const [failedSubmits, setFailedSubmits] = useState(0)
  useEffect(() => {
    if (failedSubmits) document.querySelector('[data-error]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [failedSubmits])
  const showErrors = (next: Record<string, string>) => {
    setErrors(next)
    setFailedSubmits((n) => n + 1)
  }
  const locked = Boolean(task?.hasApplications)
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setD((prev) => ({ ...prev, [key]: value }))
    // Editing a field clears its error until the next submit.
    const keys: string[] = ERROR_KEYS[key] ?? [key]
    setErrors((prev) => (keys.some((k) => k in prev) ? Object.fromEntries(Object.entries(prev).filter(([k]) => !keys.includes(k))) : prev))
  }
  const setQuestion = (key: string, patch: Partial<QuestionDraft>) =>
    setD((prev) => ({ ...prev, questions: prev.questions.map((q) => (q.key === key ? { ...q, ...patch } : q)) }))

  const onError = (err: unknown) => {
    if (isApiError(err, 'SEATS_BELOW_ACCEPTED')) showErrors({ seats: `At least ${task?.acceptedCount ?? 1} — volunteers already accepted.` })
    else if (isApiError(err, 'VALIDATION_ERROR')) showErrors(fieldErrors(err))
    else setFormError(errorMessage(err))
  }
  const create = useAction(taskApi.create, { success: 'Task published', onSuccess: (t) => navigate(`/org/tasks/${t.id}`) })
  const update = useAction((body: Partial<CreateTask>) => taskApi.update(task!.id, body), { success: 'Changes saved', onSuccess: (t) => navigate(`/org/tasks/${t.id}`) })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const body = toBody(d)
    const parsed = createTaskSchema.safeParse(body)
    const next: Record<string, string> = parsed.success ? {} : issuesToFields(parsed.error.issues)
    if (!d.category) next.category = 'Choose a category.'
    if (!d.location) next.location = 'Choose where volunteers should go.'
    if (body.startsAt && Date.parse(body.startsAt) <= Date.now() && !locked) next.startsAt = 'Choose a start time in the future.'
    if (Object.keys(next).length || !parsed.success) {
      showErrors(next)
      return
    }
    setErrors({})
    if (!task) {
      create.mutate(parsed.data, { onError })
      return
    }
    // Send only what changed. After the first application only these three may change.
    const original = toBody(initial) as Record<string, unknown>
    const allowed: (keyof CreateTask)[] = locked ? ['description', 'extraInfo', 'seats'] : (Object.keys(parsed.data) as (keyof CreateTask)[])
    const changes = Object.fromEntries(allowed.filter((k) => !sameValue(k, parsed.data[k], original[k])).map((k) => [k, parsed.data[k]])) as Partial<CreateTask>
    if (Object.keys(changes).length === 0) {
      toast.show('info', 'Nothing has changed')
      return
    }
    update.mutate(changes, { onError })
  }

  const start = safeIso(d.date, d.start)
  const end = safeIso(d.date, d.end)
  const hours = start && end && Date.parse(end) > Date.parse(start) ? durationHours(start, end) : null
  const preview: TaskSummary = {
    id: 'preview',
    title: d.title.trim() || 'Your task title',
    category: d.category || 'OTHER',
    location: d.location ?? { address: 'Location', lat: 0, lng: 0, placeId: null },
    startsAt: start ?? new Date().toISOString(),
    endsAt: end ?? new Date().toISOString(),
    seats: Math.max(1, Number(d.seats) || 1),
    acceptedCount: task?.acceptedCount ?? 0,
    status: 'PUBLISHED',
    organization: { id: org.id, name: org.name, logoUrl: org.logoUrl },
  }
  const today = fromIso(new Date().toISOString()).date
  const saving = create.isPending || update.isPending

  return (
    <>
      <Link to={task ? `/org/tasks/${task.id}` : '/org/tasks'} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
        <ArrowLeft className="size-4" /> {task ? 'Back to the task' : 'Tasks'}
      </Link>
      <PageHeader title={task ? 'Edit task' : 'Create a task'} description={task ? task.title : 'Volunteers nearby see it on the map as soon as you publish.'} />

      {locked && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#f3dca6] bg-[#fdf6e6] p-4 text-sm text-[#6b4a00]">
          <Lock className="mt-0.5 size-4 shrink-0" />
          <p>
            Volunteers have already applied, so only the <strong>description</strong>, <strong>good to know</strong> and <strong>number of volunteers</strong> can change. To change anything else, cancel this task and create a new one.
          </p>
        </div>
      )}

      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-6">
          <Card className="grid gap-5 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-ink">The task</h2>
            <Field label="Title" error={errors.title} hint="Short and clear, like “Pack food parcels for 40 families”.">
              {(p) => <Input {...p} value={d.title} maxLength={120} disabled={locked} onChange={(e) => set('title', e.target.value)} />}
            </Field>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-ink" id="cat-label">
                Category
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="cat-label">
                {CATEGORIES.map((c) => (
                  <Chip key={c.value} active={d.category === c.value} disabled={locked} icon={<c.icon className="size-4" />} onClick={() => set('category', c.value)} className="disabled:opacity-60">
                    {c.label}
                  </Chip>
                ))}
              </div>
              {errors.category && <p data-error className="text-[13px] text-coral-700">{errors.category}</p>}
            </div>
            <Field label="Description" error={errors.description} hint="What volunteers will do, and why it matters.">
              {(p) => <Textarea {...p} rows={5} maxLength={3000} value={d.description} onChange={(e) => set('description', e.target.value)} />}
            </Field>
            <Field label="Good to know" optional error={errors.extraInfo} hint="Parking, what to wear or bring, who to ask for. The task assistant answers volunteers’ questions from this.">
              {(p) => <Textarea {...p} rows={4} maxLength={3000} value={d.extraInfo} onChange={(e) => set('extraInfo', e.target.value)} />}
            </Field>
          </Card>

          <Card className="grid gap-5 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-ink">When and where</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" error={errors.startsAt}>
                {(p) => <Input {...p} type="date" min={today} value={d.date} disabled={locked} onChange={(e) => set('date', e.target.value)} />}
              </Field>
              <Field label="Starts">
                {(p) => <Input {...p} type="time" step={900} value={d.start} disabled={locked} onChange={(e) => set('start', e.target.value)} />}
              </Field>
              <Field label="Ends" error={errors.endsAt ? 'Must be after the start, on the same day.' : undefined} hint={hours ? formatHours(hours) : undefined}>
                {(p) => <Input {...p} type="time" step={900} value={d.end} disabled={locked} onChange={(e) => set('end', e.target.value)} />}
              </Field>
            </div>
            <Field label="Location" error={errors.location} hint={locked ? undefined : 'Search for the address. Volunteers see it on the map.'}>
              {(p) => (locked ? <Input {...p} value={d.location?.address ?? ''} disabled /> : <LocationPicker id={p.id} invalid={Boolean(errors.location)} value={d.location} onChange={(l) => set('location', l)} showMap />)}
            </Field>
          </Card>

          <Card className="grid gap-5 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-ink">Volunteers</h2>
            <Field label="How many volunteers do you need?" error={errors.seats} hint={task?.acceptedCount ? `${task.acceptedCount} already accepted, so at least ${task.acceptedCount}.` : 'Between 1 and 1000.'} className="sm:max-w-xs">
              {(p) => <Input {...p} type="number" inputMode="numeric" min={Math.max(1, task?.acceptedCount ?? 1)} max={1000} value={d.seats} onChange={(e) => set('seats', e.target.value)} />}
            </Field>

            <div className="border-t border-line pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="font-bold text-ink">Questions for applicants</h3>
                  <p className="text-sm text-muted">Optional, up to {MAX_QUESTIONS}. Volunteers answer them when they apply.</p>
                </div>
                {!locked && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Plus className="size-4" />}
                    disabled={d.questions.length >= MAX_QUESTIONS}
                    onClick={() => set('questions', [...d.questions, { key: newKey(), text: '', type: 'YES_NO', options: [], required: true }])}
                  >
                    Add a question
                  </Button>
                )}
              </div>
              {d.questions.length === 0 ? (
                <p className="mt-4 rounded-xl bg-sage-50 px-4 py-3 text-sm text-muted">No questions. Volunteers apply with one click.</p>
              ) : (
                <ol className="mt-4 grid gap-3">
                  {d.questions.map((q, i) => (
                    <li key={q.key} className="rounded-2xl border border-line bg-cream/60 p-4">
                      <div className="flex items-start gap-3">
                        <span className="mt-2.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-forest-700 text-xs font-bold text-white">{i + 1}</span>
                        <div className="grid flex-1 gap-3">
                          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                            <Field label="Question" error={errors[`questions.${i}.text`]}>
                              {(p) => <Input {...p} value={q.text} maxLength={200} disabled={locked} placeholder="e.g. Do you have a car?" onChange={(e) => setQuestion(q.key, { text: e.target.value })} />}
                            </Field>
                            <Field label="Answer type">
                              {(p) => (
                                <Select
                                  {...p}
                                  value={q.type}
                                  disabled={locked}
                                  onChange={(e) => {
                                    const type = e.target.value as QuestionType
                                    setQuestion(q.key, { type, options: type === 'CHOICE' ? (q.options.length ? q.options : ['', '']) : [] })
                                  }}
                                >
                                  {QUESTION_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>
                                      {t.label}
                                    </option>
                                  ))}
                                </Select>
                              )}
                            </Field>
                          </div>
                          {q.type === 'CHOICE' && (
                            <div className="grid gap-2">
                              <span className="text-sm font-semibold text-ink">Options</span>
                              {q.options.map((o, oi) => (
                                <div key={oi} className="flex gap-2">
                                  <Input
                                    value={o}
                                    maxLength={100}
                                    disabled={locked}
                                    aria-label={`Option ${oi + 1}`}
                                    placeholder={`Option ${oi + 1}`}
                                    onChange={(e) => setQuestion(q.key, { options: q.options.map((x, xi) => (xi === oi ? e.target.value : x)) })}
                                  />
                                  {!locked && q.options.length > 2 && (
                                    <button type="button" className="rounded-xl px-2 text-muted hover:bg-white hover:text-coral-700" aria-label={`Remove option ${oi + 1}`} onClick={() => setQuestion(q.key, { options: q.options.filter((_, xi) => xi !== oi) })}>
                                      <X className="size-4" />
                                    </button>
                                  )}
                                </div>
                              ))}
                              {errors[`questions.${i}.options`] && <p data-error className="text-[13px] text-coral-700">Add at least two options.</p>}
                              {!locked && q.options.length < 10 && (
                                <button type="button" className="justify-self-start text-sm font-semibold text-forest-700 hover:underline" onClick={() => setQuestion(q.key, { options: [...q.options, ''] })}>
                                  + Add option
                                </button>
                              )}
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <Checkbox label="Required" checked={q.required} disabled={locked} onChange={(e) => setQuestion(q.key, { required: e.target.checked })} />
                            {!locked && (
                              <button type="button" onClick={() => set('questions', d.questions.filter((x) => x.key !== q.key))} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-muted hover:bg-white hover:text-coral-700">
                                <Trash2 className="size-4" /> Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>

          {formError && <InlineError>{formError}</InlineError>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <ButtonLink to={task ? `/org/tasks/${task.id}` : '/org/tasks'} variant="ghost">
              Cancel
            </ButtonLink>
            <Button type="submit" size="lg" loading={saving}>
              {task ? 'Save changes' : 'Publish task'}
            </Button>
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 grid gap-4">
            <p className="text-xs font-bold tracking-wide text-muted uppercase">Preview</p>
            <div inert className={cn('pointer-events-none', !d.title && 'opacity-80')}>
              <TaskCard task={preview} />
            </div>
            <div className="rounded-card border border-line bg-white p-5 text-sm">
              <p className="flex items-center gap-2 font-semibold text-ink">
                <Lightbulb className="size-4 text-coral-500" /> Tips for more volunteers
              </p>
              <ul className="mt-3 grid list-disc gap-2 ps-5 text-muted">
                <li>Tasks of 1–3 hours fill up fastest.</li>
                <li>Say exactly where to meet and who to ask for.</li>
                <li>Ask only what you need to decide.</li>
              </ul>
            </div>
          </div>
        </aside>
      </form>
    </>
  )
}
