import { useEffect, useId, useState } from 'react'
import { STATUS_LABELS, type TicketStatus } from '../lib/types'
import { statusBadge } from '../lib/ui'
import { Check } from './Icons'
import StatusBadge from './StatusBadge'

const ORDER: TicketStatus[] = ['quote', 'scheduled', 'in_progress', 'complete']

/**
 * The job status as a small badge with ▾. Tapping it opens a list of the four statuses;
 * choosing one calls onChange (which saves it) and closes the list.
 */
export default function StatusSelect(props: {
  value: TicketStatus
  saving: boolean
  onChange: (status: TicketStatus) => void
}) {
  const { value, saving, onChange } = props
  const [open, setOpen] = useState(false)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Status: ${STATUS_LABELS[value]}. Change status`}
        disabled={saving}
        onClick={() => setOpen((o) => !o)}
        className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded-full pr-1 pl-2 text-neutral-600 focus-visible:outline-2 focus-visible:outline-black disabled:opacity-50"
      >
        <StatusBadge status={value} />
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-4">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <>
          {/* Tapping anywhere outside the list closes it without a change. */}
          <div aria-hidden="true" className="fixed inset-0 z-20 bg-black/10" onClick={() => setOpen(false)} />
          <ul
            id={listId}
            role="listbox"
            aria-label="Status"
            className="absolute top-12 right-0 z-30 w-56 rounded-3xl bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]"
          >
            {ORDER.map((s) => (
              <li key={s} role="option" aria-selected={s === value}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    if (s !== value) onChange(s)
                  }}
                  className={`flex min-h-13 w-full items-center justify-between rounded-2xl px-3 focus-visible:outline-2 focus-visible:outline-black ${s === value ? 'bg-neutral-100' : 'active:bg-neutral-100'}`}
                >
                  <span className={`rounded-full px-3 py-1 text-[15px] font-semibold ${statusBadge[s]}`}>{STATUS_LABELS[s]}</span>
                  {s === value && <Check className="size-5 text-gray-900" />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
