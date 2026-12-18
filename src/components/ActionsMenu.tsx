import { useEffect, useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Dots } from './Icons'

export type MenuItem = {
  label: string
  icon: ReactNode
  /** A link (Edit) or an action (Delete). */
  to?: string
  onSelect?: () => void
  danger?: boolean
  /** When set, the item is greyed out and this says why (e.g. "Delete their cars first"). */
  disabledReason?: string
}

const itemClass =
  'flex min-h-13 w-full items-center gap-3 rounded-2xl px-3.5 text-left text-[17px] font-medium active:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-black'

/** The ⋮ button and its small menu (Edit, Delete). Closes on a tap outside, Escape or choosing an item. */
export default function ActionsMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false)
  const menuId = useId()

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
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex size-11 items-center justify-center rounded-full text-gray-900 active:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-black"
      >
        <Dots className="size-6" />
      </button>
      {open && (
        <>
          {/* Tapping anywhere outside the menu closes it. */}
          <div aria-hidden="true" className="fixed inset-0 z-20 bg-black/10" onClick={() => setOpen(false)} />
          <div
            id={menuId}
            role="menu"
            aria-label={label}
            className="absolute top-12 right-0 z-30 w-60 rounded-3xl bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.18)]"
          >
            {items.map((item) => {
              const colour = item.disabledReason ? 'text-neutral-400' : item.danger ? 'text-red-700' : 'text-gray-900'
              const content = (
                <>
                  <span className="shrink-0">{item.icon}</span>
                  <span className="min-w-0">
                    <span className="block">{item.label}</span>
                    {item.disabledReason && <span className="block text-sm text-neutral-600">{item.disabledReason}</span>}
                  </span>
                </>
              )
              if (item.to && !item.disabledReason)
                return (
                  <Link key={item.label} to={item.to} role="menuitem" className={`${itemClass} ${colour}`}>
                    {content}
                  </Link>
                )
              return (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={Boolean(item.disabledReason)}
                  onClick={() => {
                    setOpen(false)
                    item.onSelect?.()
                  }}
                  className={`${itemClass} py-2 ${colour}`}
                >
                  {content}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
