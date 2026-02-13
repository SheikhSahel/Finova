import { useEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from 'react'

type PreviewBreakdown = {
  matched: number
  categoryChanged: number
  tagsAdded: number
  accountAssigned: number
  topRules: Array<{ name: string; count: number }>
}

type ImportPreviewModalProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  summary: {
    fileName: string
    totalRows: number
    imported: number
    skipped: number
    errors: string[]
  }
  preview: PreviewBreakdown
}

export default function ImportPreviewModal({
  isOpen,
  onClose,
  onConfirm,
  summary,
  preview,
}: ImportPreviewModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const firstButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!isOpen) return

    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => firstButtonRef.current?.focus(), 0)

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown as EventListener)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown as EventListener)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return
    if (!dialogRef.current) return

    const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable.length) return

    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const stats = useMemo(
    () => [
      { label: 'Rows matched rules', value: preview.matched },
      { label: 'Category changes', value: preview.categoryChanged },
      { label: 'Tags added', value: preview.tagsAdded },
      { label: 'Account assigned', value: preview.accountAssigned },
    ],
    [preview],
  )

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/80 p-6 backdrop-blur"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-preview-title"
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-2xl rounded-3xl border border-white/10 bg-ink-800 p-6 text-white shadow-glow"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-mist-100/60">
              Import preview
            </p>
            <h2 id="import-preview-title" className="mt-2 text-2xl font-semibold">
              Review automated changes
            </h2>
            <p className="mt-2 text-sm text-mist-100/70">
              {summary.fileName} · {summary.totalRows} rows
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 px-3 py-1 text-sm text-mist-100/80 transition hover:border-white/30 hover:text-white"
          >
            Close
          </button>
        </div>

        <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-ink-700/50 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-3 text-xs text-mist-100/70">
            <span>{summary.imported} ready to import</span>
            <span>{summary.skipped} skipped</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/10 px-3 py-2">
                <p className="text-xs text-mist-100/60">{stat.label}</p>
                <p className="text-lg font-semibold text-white">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-3">
          <p className="text-sm font-medium text-white">Top matching rules</p>
          {preview.topRules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-sm text-mist-100/60">
              No rules matched this import.
            </div>
          ) : (
            <div className="grid gap-2">
              {preview.topRules.map((rule) => (
                <div
                  key={rule.name}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-ink-700/40 px-4 py-2 text-sm"
                >
                  <span className="text-white">{rule.name}</span>
                  <span className="text-xs text-mist-100/70">{rule.count} rows</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {summary.errors.length > 0 && (
          <div className="mt-6 rounded-2xl border border-amber-200/40 bg-amber-200/10 px-4 py-3 text-xs text-amber-100">
            {summary.errors.join(' ')}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 px-4 py-2 text-sm text-mist-100/80"
          >
            Cancel
          </button>
          <button
            ref={firstButtonRef}
            type="button"
            onClick={onConfirm}
            className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-ink-900"
          >
            Import {summary.imported}
          </button>
        </div>
      </div>
    </div>
  )
}
