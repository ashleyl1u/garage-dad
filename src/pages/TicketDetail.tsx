import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Car, Client, Part, Ticket } from '../lib/types'
import { carLabel, clientName, formatDate, errorText } from '../lib/format'
import { formatMoney } from '../lib/money'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { useGoBack } from '../lib/nav'
import StatusBadge from '../components/StatusBadge'

type TicketFull = Ticket & {
  parts: Part[]
  cars: Pick<Car, 'id' | 'year' | 'make' | 'model'> & { clients: Pick<Client, 'id' | 'first_name' | 'last_name'> }
}

export default function TicketDetail() {
  const { id } = useParams()
  const [ticket, setTicket] = useState<TicketFull | null>(null)
  const goBack = useGoBack(ticket ? `/cars/${ticket.car_id}` : '/')
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!id) return
    let ignore = false
    setLoading(true)
    setNotFound(false)
    setError(null)
    supabase
      .from('tickets')
      .select('*, parts(*), cars(id, year, make, model, clients(id, first_name, last_name))')
      .eq('id', id)
      .order('created_at', { referencedTable: 'parts' })
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (ignore) return
          if (error) setError(`Couldn't load job: ${error.message}`)
          else if (!data) setNotFound(true)
          else setTicket(data as unknown as TicketFull)
          setLoading(false)
        },
        (err) => {
          if (ignore) return
          setError(`Couldn't load job: ${errorText(err)}`)
          setLoading(false)
        },
      )
    return () => {
      ignore = true
    }
  }, [id, reload])

  async function handleDelete() {
    if (!ticket || deleting) return
    const message = `Delete the job "${ticket.job_name}" on ${formatDate(ticket.job_date)}? Its parts are deleted too. This can't be undone.`
    if (!window.confirm(message)) return
    setDeleting(true)
    setError(null)
    // Parts are removed by the database (on delete cascade).
    let result
    try {
      result = await supabase.from('tickets').delete().eq('id', ticket.id)
    } catch (err) {
      setDeleting(false)
      setError(`Couldn't delete: ${errorText(err)}`)
      return
    }
    setDeleting(false)
    const { error } = result
    if (error) {
      setError(`Couldn't delete: ${error.message}`)
      return
    }
    goBack()
  }

  if (loading) return <p className={ui.muted}>Loading job…</p>
  if (notFound)
    return (
      <div className="space-y-3">
        <p className={ui.sectionTitle}>Job not found</p>
        <Link to="/" className={ui.link}>
          Back to clients
        </Link>
      </div>
    )
  if (!ticket) return <LoadError message={error ?? "Couldn't load job."} onRetry={() => setReload((n) => n + 1)} />

  const car = ticket.cars

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h1 className={`${ui.pageTitle} break-words`}>{ticket.job_name}</h1>
          <p className="flex flex-wrap gap-x-3">
            <Link to={`/cars/${car.id}`} className={`${ui.link} inline-flex min-h-11 items-center`}>
              {carLabel(car)}
            </Link>
            <Link to={`/clients/${car.clients.id}`} className={`${ui.link} inline-flex min-h-11 items-center`}>
              {clientName(car.clients)}
            </Link>
          </p>
        </div>
        <dl className={`${ui.card} grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-base`}>
          <dt className="text-gray-600">Status</dt>
          <dd>
            <StatusBadge status={ticket.status} />
          </dd>
          <dt className="text-gray-600">Date</dt>
          <dd>{formatDate(ticket.job_date)}</dd>
          <dt className="text-gray-600">Total charged</dt>
          <dd className="font-semibold">{formatMoney(ticket.total_charged)}</dd>
        </dl>
        <div className="flex gap-3">
          <Link to={`/tickets/${ticket.id}/edit`} className={`${ui.btnSecondary} flex-1`}>
            Edit job
          </Link>
          <button onClick={handleDelete} disabled={deleting} className={ui.btnDanger}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
        {error && <p className={ui.errorBox}>{error}</p>}
      </section>

      <section className="space-y-2">
        <h2 className={ui.sectionTitle}>Parts</h2>
        {ticket.parts.length === 0 ? (
          <p className={ui.muted}>No parts.</p>
        ) : (
          <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
            {ticket.parts.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3 p-3">
                <span className="min-w-0">
                  <span className="block break-words">{p.name}</span>
                  {p.supplier_name && <span className="block text-sm text-gray-600">{p.supplier_name}</span>}
                </span>
                <span className="shrink-0">{formatMoney(p.cost)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className={ui.sectionTitle}>Notes</h2>
        {ticket.notes ? (
          <p className={`${ui.card} break-words whitespace-pre-wrap`}>{ticket.notes}</p>
        ) : (
          <p className={ui.muted}>No notes.</p>
        )}
      </section>
    </div>
  )
}
