import type { Question } from '@volunteer-hours/shared'
import { useState } from 'react'
import { Button } from '../../components/ui/Button.tsx'
import { Field, Input, Select } from '../../components/ui/Field.tsx'
import { Modal } from '../../components/ui/Modal.tsx'
import { InlineError } from '../../components/ui/States.tsx'
import { cn } from '../../lib/cn.ts'
import { errorMessage, fieldErrors } from '../../lib/errors.ts'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  questions: Question[]
  loading: boolean
  error: unknown
  onSubmit: (answers: { questionId: string; value: string }[]) => void
}

export function ApplyDialog({ open, onClose, title, questions, loading, error, onSubmit }: Props) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const serverFields = fieldErrors(error)

  const submit = () => {
    const errs: Record<string, string> = {}
    for (const q of questions) {
      const v = (values[q.id] ?? '').trim()
      if (q.required && !v) errs[q.id] = 'This question is required'
      if (v.length > 500) errs[q.id] = 'Keep your answer under 500 characters'
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSubmit(
      questions
        .filter((q) => (values[q.id] ?? '').trim())
        .map((q) => ({ questionId: q.id, value: values[q.id].trim() })),
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={questions.length ? 'A few questions first' : 'Confirm your application'}
      description={questions.length ? `${title} · The organization will see your answers and your profile.` : `Apply to “${title}”? The organization will see your profile, including your email and phone.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            Send application
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        {error && !Object.keys(serverFields).length ? <InlineError>{errorMessage(error)}</InlineError> : null}
        {questions.map((q) => {
          const err = errors[q.id] ?? serverFields[`answers.${q.id}`]
          const set = (v: string) => setValues((s) => ({ ...s, [q.id]: v }))
          return (
            <Field key={q.id} label={q.text} optional={!q.required} error={err}>
              {(p) =>
                q.type === 'YES_NO' ? (
                  <div className="flex gap-2" role="radiogroup" aria-label={q.text}>
                    {['yes', 'no'].map((v) => (
                      <button
                        key={v}
                        type="button"
                        role="radio"
                        aria-checked={values[q.id] === v}
                        onClick={() => set(v)}
                        className={cn(
                          'h-11 flex-1 rounded-xl border text-sm font-semibold capitalize transition',
                          values[q.id] === v ? 'border-forest-700 bg-forest-700 text-white' : 'border-line bg-white text-ink hover:border-sage-300',
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                ) : q.type === 'CHOICE' ? (
                  <Select {...p} value={values[q.id] ?? ''} onChange={(e) => set(e.target.value)}>
                    <option value="">Choose an option</option>
                    {q.options.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input {...p} value={values[q.id] ?? ''} maxLength={500} onChange={(e) => set(e.target.value)} />
                )
              }
            </Field>
          )
        })}
      </div>
    </Modal>
  )
}
