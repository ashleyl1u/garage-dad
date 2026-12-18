import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUS_LABELS, type Car, type Client, type Ticket, type TicketStatus } from '../lib/types'
import { carLabel, clientName, dateParts, errorText } from '../lib/format'
import { formatMoney } from '../lib/money'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { useGoBack } from '../lib/nav'
import StatusBadge from '../components/StatusBadge'

type CarWithOwner = Car & { clients: Pick<Client, 'id' | 'first_name' | 'last_name'> }
type TicketRow = Pick<Ticket, 'id' | 'job_name' | 'status' | 'total_charged' | 'job_date' | 'created_at'> & {
  parts: { count: number }[]
}
type Filter = 'all' | TicketStatus

const FILTERS: Filter[] = ['all', ...(Object.keys(STATUS_LABELS) as TicketStatus[])]

export default function CarDetail() {
  const { id } = useParams()
  const [car, setCar] = useState<CarWithOwner | null>(null)
  const goBack = useGoBack(car ? `/clients/${car.client_id}` : '/')
  const [tickets, setTickets] = useState<TicketRow[]>([])
  const [filter, setFilter] = useState<Filter>('all')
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
    Promise.all([
      supabase.from('cars').select('*, clients(id, first_name, last_name)').eq('id', id).maybeSingle(),
      supabase
        .from('tickets')
        .select('id, job_name, status, total_charged, job_date, created_at, parts(count)')
        .eq('car_id', id)
        .order('job_date', { ascending: false })
        .order('created_at', { ascending: false }),
    ]).then(([carRes, ticketsRes]) => {
      if (ignore) return
      const err = carRes.error ?? ticketsRes.error
      if (err) setError(`Couldn't load car: ${err.message}`)
      else if (!carRes.data) setNotFound(true)
      else {
        setCar(carRes.data as unknown as CarWithOwner)
        setTickets((ticketsRes.data ?? []) as unknown as TicketRow[])
      }
      setLoading(false)
    }).catch((err) => {
      if (ignore) return
      setError(`Couldn't load car: ${errorText(err)}`)
      setLoading(false)
    })
    return () => {
      ignore = true
    }
  }, [id, reload])

  async function handleDelete() {
    if (!car || deleting) return
    if (!window.confirm(`Delete ${carLabel(car)}? This can't be undone.`)) return
    setDeleting(true)
    setError(null)
    let result
    try {
      result = await supabase.from('cars').delete().eq('id', car.id)
    } catch (err) {
      setDeleting(false)
      setError(`Couldn't delete: ${errorText(err)}`)
      return
    }
    setDeleting(false)
    const { error } = result
    if (error) {
      setError(
        error.code === '23503'
          ? 'This car has jobs logged. Delete those first.'
          : `Couldn't delete: ${error.message}`,
      )
      return
    }
    goBack()
  }

  if (loading) return <p className={ui.muted}>Loading car…</p>
  if (notFound)
    return (
      <div className="space-y-3">
        <p className={ui.sectionTitle}>Car not found</p>
        <Link to="/" className={ui.link}>
          Back to clients
        </Link>
      </div>
    )
  if (!car) return <LoadError message={error ?? "Couldn't load car."} onRetry={() => setReload((n) => n + 1)} />

  const hasTickets = tickets.length > 0
  const shown = filter === 'all' ? tickets : tickets.filter((t) => t.status === filter)
  const countFor = (f: Filter) => (f === 'all' ? tickets.length : tickets.filter((t) => t.status === f).length)

  return (
    <div className="space-y-6">
      <section>
        <div className="flex items-start justify-between gap-3">
          <h1 className={`${ui.pageTitle} min-w-0 break-words`}>{carLabel(car)}</h1>
          <Link to={`/cars/${car.id}/edit`} className={`${ui.btnSecondary} shrink-0`}>
            Edit car
          </Link>
        </div>
        <Link to={`/clients/${car.clients.id}`} className={ui.link}>
          Owner: {clientName(car.clients)}
        </Link>
        <p className="text-base break-all text-gray-700">{car.vin ? `VIN ${car.vin}` : 'No VIN'}</p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className={ui.sectionTitle}>Job history</h2>
          <Link to={`/cars/${car.id}/tickets/new`} state={{ fromCar: true }} className={ui.btnPrimary}>
            + Job
          </Link>
        </div>
        {!hasTickets && <p className={ui.muted}>No jobs yet. Tap "+ Job" to log the first one.</p>}
        {hasTickets && (
          // One row that scrolls sideways; the cut-off button at the edge shows there is more.
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap ${
                  filter === f ? 'border-navy bg-navy text-white' : 'border-airy bg-white text-gray-900'
                }`}
              >
                {f === 'all' ? 'All' : STATUS_LABELS[f]} ({countFor(f)})
              </button>
            ))}
          </div>
        )}
        {hasTickets && shown.length === 0 && <p className={ui.muted}>No jobs with this status.</p>}
        <ul className="space-y-2">
          {shown.map((t) => {
            const partCount = t.parts[0]?.count ?? 0
            const date = dateParts(t.job_date)
            return (
              <li key={t.id}>
                <Link to={`/tickets/${t.id}`} className={`${ui.cardLink} grid grid-cols-[3.5rem_1fr_auto] gap-3`}>
                  <span className="text-center leading-tight">
                    <span className="block font-semibold whitespace-nowrap">{date.day}</span>
                    <span className="block text-sm text-gray-700">{date.year}</span>
                  </span>
                  <span className="min-w-0 space-y-1">
                    <span className="block font-semibold break-words">{t.job_name}</span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <StatusBadge status={t.status} />
                      <span className="text-sm text-gray-700">
                        {partCount} {partCount === 1 ? 'part' : 'parts'}
                      </span>
                    </span>
                  </span>
                  <span className="text-right font-semibold tabular-nums">{formatMoney(t.total_charged)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Deleting a car is rare, so it sits at the end, away from the job list. */}
      <section className="space-y-2 border-t border-airy pt-4">
        <button onClick={handleDelete} disabled={deleting || hasTickets} className={`${ui.btnDanger} w-full`}>
          {deleting ? 'Deleting…' : 'Delete car'}
        </button>
        {hasTickets && <p className={ui.muted}>To delete this car, delete its jobs first.</p>}
        {error && <p className={ui.errorBox}>{error}</p>}
      </section>
    </div>
  )
}
