import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ui } from '../lib/ui'
import { Plus } from './Icons'

/**
 * The screen's main "add" action: a black pill fixed to the bottom, where a thumb reaches it.
 * The page needs bottom padding (pb-28) so its last item isn't hidden behind it.
 */
export default function BottomAction({ to, state, children }: { to: string; state?: unknown; children: ReactNode }) {
  return (
    <div className={ui.bottomBar}>
      <div className="mx-auto max-w-2xl">
        <Link to={to} state={state} className={`${ui.btnPrimary} h-14 w-full gap-2`}>
          <Plus />
          {children}
        </Link>
      </div>
    </div>
  )
}
