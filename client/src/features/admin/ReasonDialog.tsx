import { useState } from 'react'
import { Button } from '../../components/ui/Button.tsx'
import { Field, Textarea } from '../../components/ui/Field.tsx'
import { Modal } from '../../components/ui/Modal.tsx'

/**
 * Asks for the required reason (1-500 characters) before a reject or suspend action.
 * Give it a `key` per target so the text starts empty each time.
 */
export function ReasonDialog({
  open,
  title,
  description,
  confirmLabel,
  placeholder,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean
  title: string
  description?: string
  confirmLabel: string
  placeholder?: string
  loading?: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)

  const empty = reason.trim().length === 0
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Back
          </Button>
          <Button
            variant="danger"
            loading={loading}
            onClick={() => {
              setTouched(true)
              if (!empty) onConfirm(reason.trim())
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <Field label="Reason" error={touched && empty ? 'Please write a reason. It is shared with the organization.' : undefined} hint={`Shared with the organization · ${reason.length} / 500`}>
        {(p) => <Textarea {...p} rows={4} maxLength={500} value={reason} placeholder={placeholder} onChange={(e) => setReason(e.target.value)} />}
      </Field>
    </Modal>
  )
}
