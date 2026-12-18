import { useEffect } from 'react'
import { ui } from '../lib/ui'
import { Trash } from './Icons'

/**
 * The delete question, sliding up from the bottom of the screen. Used instead of window.confirm,
 * which browsers can block silently (the answer then counts as No and nothing happens).
 */
export default function ConfirmSheet(props: {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  busy: boolean
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}) {
  const { open, busy, onCancel } = props

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onCancel()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-40">
      <div aria-hidden="true" className="absolute inset-0 bg-black/35" onClick={() => !busy && onCancel()} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="absolute inset-x-0 bottom-0 mx-auto max-w-2xl space-y-3 rounded-t-[1.75rem] bg-white px-5 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <span className="flex size-13 items-center justify-center rounded-full bg-red-50 text-red-700">
          <Trash className="size-6" />
        </span>
        <h2 id="confirm-title" className="text-[22px] font-semibold text-gray-900">
          {props.title}
        </h2>
        <p id="confirm-message" className="text-neutral-600">
          {props.message}
        </p>
        {props.error && (
          <p role="alert" className={ui.errorBox}>
            {props.error}
          </p>
        )}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={props.onConfirm}
            disabled={busy}
            className={`${ui.btnDangerSolid} h-14 w-full`}
          >
            {busy ? 'Deleting…' : props.confirmLabel}
          </button>
          {/* Keep is focused first, so Enter never deletes by accident. */}
          <button type="button" onClick={onCancel} disabled={busy} autoFocus className={`${ui.btnSecondary} h-14 w-full`}>
            Keep
          </button>
        </div>
      </div>
    </div>
  )
}
