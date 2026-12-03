import { ALLOWED_FILE_TYPES, MAX_FILE_BYTES } from '@volunteer-hours/shared'
import { FileCheck2, Upload } from 'lucide-react'

export function checkLocalFile(file: File | null, imagesOnly = false): string | null {
  if (!file) return null
  if (file.size > MAX_FILE_BYTES) return 'The file is larger than 5 MB.'
  const allowed: readonly string[] = imagesOnly ? ['image/jpeg', 'image/png'] : ALLOWED_FILE_TYPES
  if (!allowed.includes(file.type)) return imagesOnly ? 'Please choose a JPG or PNG image.' : 'Please choose a JPG, PNG or PDF file.'
  return null
}

export function FileDrop({ id, file, onChange, accept, label, invalid }: { id: string; file: File | null; onChange: (f: File | null) => void; accept: string; label: string; invalid?: boolean }) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-center gap-4 rounded-xl border border-dashed px-4 py-4 transition hover:border-forest-500 hover:bg-sage-50 ${invalid ? 'border-coral-500 bg-coral-50' : 'border-sage-300 bg-white'}`}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700">
        {file ? <FileCheck2 className="size-5" /> : <Upload className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{file ? file.name : label}</span>
        <span className="block text-xs text-muted">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'JPG, PNG or PDF, up to 5 MB'}</span>
      </span>
      <input id={id} type="file" accept={accept} className="sr-only" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
    </label>
  )
}
