import { useEffect, useRef } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from 'react'

type BankSyncModalProps = {
  isOpen: boolean
  onClose: () => void
}

export default function BankSyncModal({ isOpen, onClose }: BankSyncModalProps) {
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

  if (!isOpen) return null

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

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink-900/80 p-6 backdrop-blur"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bank-sync-title"
        onKeyDown={handleDialogKeyDown}
        className="w-full max-w-lg rounded-3xl border border-white/10 bg-ink-800 p-6 text-white shadow-glow"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-mist-100/60">
              Bank sync
            </p>
            <h2 id="bank-sync-title" className="mt-2 text-2xl font-semibold">
              Connect your bank
            </h2>
            <p className="mt-2 text-sm text-mist-100/70">
              This is a placeholder for Plaid or another bank sync provider.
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

        <div className="mt-6 rounded-2xl border border-white/10 bg-ink-700/60 p-4 text-sm text-mist-100/80">
          <p>
            Next steps:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>Configure your Plaid public key.</li>
            <li>Launch the Link flow and capture access tokens.</li>
            <li>Sync transactions into the expense feed.</li>
          </ul>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            ref={firstButtonRef}
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-ink-900 transition hover:bg-mist-100"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
