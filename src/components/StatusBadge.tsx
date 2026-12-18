import { STATUS_LABELS, type TicketStatus } from '../lib/types'
import { statusBadge } from '../lib/ui'

// Colour plus text, so status never depends on colour alone.
export default function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${statusBadge[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}
