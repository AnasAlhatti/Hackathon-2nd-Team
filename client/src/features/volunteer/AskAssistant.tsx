import { contactSchema, type Contact } from '@volunteer-hours/shared'
import { Bot, Mail, Phone, SendHorizonal, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/ui/Button.tsx'
import { cn } from '../../lib/cn.ts'
import { ApiError } from '../../lib/api.ts'
import { taskApi } from '../../lib/endpoints.ts'
import { errorMessage } from '../../lib/errors.ts'
import { useAuth } from '../auth/AuthProvider.tsx'

type Turn =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; text: string; contact: Contact | null; tone: 'answer' | 'unknown' | 'error' }

const SUGGESTIONS = ['What should I bring?', 'Is there parking?', 'Can I bring a friend?', 'Do I need experience?', 'Is transportation provided?']

/**
 * Task FAQ assistant (POST /api/tasks/:id/ask). Each question is independent:
 * the server keeps no conversation memory and answers only from the task,
 * its extra information and the organization’s description.
 */
export function AskAssistant({ taskId, organizationName }: { taskId: string; organizationName: string }) {
  const { user } = useAuth()
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  const nextId = useRef(1)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [turns, pending])

  const ask = async (question: string) => {
    const q = question.trim()
    if (!q || pending) return
    setInput('')
    setTurns((t) => [...t, { id: nextId.current++, role: 'user', text: q }])
    setPending(true)
    try {
      const res = await taskApi.ask(taskId, q.slice(0, 500))
      setTurns((t) => [...t, { id: nextId.current++, role: 'assistant', text: res.answer, contact: res.contact, tone: res.answered ? 'answer' : 'unknown' }])
    } catch (error) {
      let contact: Contact | null = null
      if (error instanceof ApiError && error.code === 'AI_UNAVAILABLE') {
        const parsed = contactSchema.safeParse((error.details as { contact?: unknown } | undefined)?.contact)
        contact = parsed.success ? parsed.data : null
      }
      const text =
        error instanceof ApiError && error.code === 'AI_UNAVAILABLE'
          ? `The assistant is unavailable right now. You can contact ${organizationName} directly.`
          : error instanceof ApiError && error.code === 'RATE_LIMITED'
            ? 'You have asked 10 questions in the last hour. Please try again later or contact the organization.'
            : errorMessage(error)
      setTurns((t) => [...t, { id: nextId.current++, role: 'assistant', text, contact, tone: 'error' }])
    } finally {
      setPending(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void ask(input)
  }

  return (
    <section className="overflow-hidden rounded-card border border-line bg-white shadow-soft" aria-labelledby="assistant-title">
      <div className="flex items-center gap-3 border-b border-line bg-gradient-to-r from-forest-800 to-forest-700 px-5 py-4 text-white">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-coral-400">
          <Bot className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="assistant-title" className="font-display font-bold">
            Ask about this task
          </h2>
          <p className="text-xs text-sage-200">Answers come only from what {organizationName} shared.</p>
        </div>
        <span className="ms-auto hidden items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-coral-400 sm:inline-flex">
          <Sparkles className="size-3" /> AI
        </span>
      </div>

      {!user || user.role !== 'VOLUNTEER' ? (
        <div className="p-5 text-sm text-muted">
          {user ? (
            'The assistant is available to volunteers.'
          ) : (
            <>
              <p>Sign in as a volunteer to ask questions like “Is there parking?” before you apply.</p>
              <Link to={`/login?next=/tasks/${taskId}`} className={buttonClass('secondary', 'sm', 'mt-4')}>
                Sign in to ask
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <div ref={logRef} className="flex max-h-80 min-h-40 flex-col gap-3 overflow-y-auto bg-cream/50 p-5" aria-live="polite">
            {turns.length === 0 && (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted">Try one of these:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void ask(s)}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-forest-700 transition hover:-translate-y-px hover:border-forest-500"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((t) =>
              t.role === 'user' ? (
                <p key={t.id} className="ms-auto max-w-[85%] animate-rise rounded-2xl rounded-ee-md bg-forest-700 px-4 py-2.5 text-sm text-white">
                  {t.text}
                </p>
              ) : (
                <div
                  key={t.id}
                  className={cn(
                    'max-w-[90%] animate-rise rounded-2xl rounded-es-md border px-4 py-3 text-sm leading-relaxed',
                    t.tone === 'answer' ? 'border-line bg-white text-ink shadow-soft' : 'border-coral-100 bg-coral-50 text-ink',
                  )}
                >
                  <p>{t.text}</p>
                  {t.contact && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={`tel:${t.contact.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-forest-700 ring-1 ring-line hover:ring-forest-500">
                        <Phone className="size-3.5" /> {t.contact.phone}
                      </a>
                      <a href={`mailto:${t.contact.email}`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-forest-700 ring-1 ring-line hover:ring-forest-500">
                        <Mail className="size-3.5" /> {t.contact.email}
                      </a>
                    </div>
                  )}
                </div>
              ),
            )}
            {pending && (
              <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-es-md border border-line bg-white px-4 py-3.5 shadow-soft" aria-label="Assistant is typing">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-1.5 animate-typing rounded-full bg-forest-500" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            )}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t border-line p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder="Type your question"
              aria-label="Your question"
              className="h-11 flex-1 rounded-full border border-line bg-white px-4 text-sm outline-none focus:border-forest-500 focus:ring-4 focus:ring-sage-200"
            />
            <button
              type="submit"
              disabled={!input.trim() || pending}
              className="inline-flex size-11 items-center justify-center rounded-full bg-forest-700 text-white transition hover:bg-forest-600 disabled:opacity-40"
              aria-label="Send question"
            >
              <SendHorizonal className="size-4.5" />
            </button>
          </form>
        </>
      )}
    </section>
  )
}
