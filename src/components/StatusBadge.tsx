import { STATUS_LABELS, type TicketStatus } from '../lib/types'

// Colour plus text, so status never depends on colour alone.
const COLOURS: Record<TicketStatus, string> = {
  quote: 'border-purple-300 bg-purple-50 text-purple-900',
  scheduled: 'border-blue-300 bg-blue-50 text-blue-900',
  in_progress: 'border-amber-300 bg-amber-50 text-amber-900',
  complete: 'border-green-300 bg-green-50 text-green-900',
}

export default function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-sm font-medium ${COLOURS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}
