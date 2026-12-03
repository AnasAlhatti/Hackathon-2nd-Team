import { ExternalLink, FileText } from 'lucide-react'
import { useState } from 'react'
import { organizationApi } from '../../lib/endpoints.ts'
import { errorMessage } from '../../lib/errors.ts'
import { Button, type ButtonSize, type ButtonVariant } from '../ui/Button.tsx'
import { Modal } from '../ui/Modal.tsx'
import { InlineError, Spinner } from '../ui/States.tsx'

/**
 * Fetches a fresh, temporary licence link (docs/api.md 5.4) and shows it in a dialog.
 * The link is never stored.
 */
export function LicenseViewer({ organizationId, name, variant = 'secondary', size = 'sm' }: { organizationId: string; name: string; variant?: ButtonVariant; size?: ButtonSize }) {
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const show = async () => {
    setOpen(true)
    setUrl(null)
    setError(null)
    try {
      const res = await organizationApi.licenseUrl(organizationId)
      setUrl(res.url)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <Button variant={variant} size={size} icon={<FileText className="size-4" />} onClick={() => void show()}>
        View licence
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title={`Licence · ${name}`}
        footer={
          url && !url.startsWith('data:') ? (
            <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
              Open in a new tab <ExternalLink className="size-3.5" />
            </a>
          ) : undefined
        }
      >
        {error ? (
          <InlineError>{error}</InlineError>
        ) : url ? (
          <iframe src={url} title={`Licence of ${name}`} className="h-[65vh] w-full rounded-xl border border-line bg-cream" />
        ) : (
          <div className="flex h-64 items-center justify-center">
            <Spinner className="size-6" />
          </div>
        )}
      </Modal>
    </>
  )
}
