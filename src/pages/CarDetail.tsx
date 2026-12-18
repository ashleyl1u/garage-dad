import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUS_LABELS, type Car, type Client, type Ticket, type TicketStatus } from '../lib/types'
import { carLabel, clientName, errorText, formatDate } from '../lib/format'
import { formatMoney } from '../lib/money'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import BottomAction from '../components/BottomAction'
import HeaderActions from '../components/HeaderActions'
import ActionsMenu from '../components/ActionsMenu'
import ConfirmSheet from '../components/ConfirmSheet'
import { ChevronRight, Pencil, Trash } from '../components/Icons'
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
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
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

  // Runs when Delete car is tapped in the slide-up question.
  async function handleDelete() {
    if (!car || deleting) return
    setDeleting(true)
    setDeleteError(null)
    let result
    try {
      result = await supabase.from('cars').delete().eq('id', car.id)
    } catch (err) {
      setDeleting(false)
      setDeleteError(`Couldn't delete: ${errorText(err)}`)
      return
    }
    setDeleting(false)
    const { error } = result
    if (error) {
      setDeleteError(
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
    <div className="space-y-6 pb-28">
      <section className="space-y-4">
        <HeaderActions>
          <ActionsMenu
            label="Car actions"
            items={[
              { label: 'Edit car', icon: <Pencil />, to: `/cars/${car.id}/edit` },
              {
                label: 'Delete car',
                icon: <Trash />,
                danger: true,
                disabledReason: hasTickets ? 'Delete its jobs first' : undefined,
                onSelect: () => {
                  setDeleteError(null)
                  setConfirmOpen(true)
                },
              },
            ]}
          />
        </HeaderActions>
        <h1 className={`${ui.pageTitle} break-words`}>{carLabel(car)}</h1>
        <dl className="divide-y divide-neutral-200 overflow-hidden rounded-3xl border border-neutral-200">
          <div>
            <dt className="sr-only">Owner</dt>
            <dd>
              <Link to={`/clients/${car.clients.id}`} className={`${ui.factRow} active:bg-neutral-50 ${ui.focusInset}`}>
                <span className="w-16 shrink-0 text-neutral-600" aria-hidden="true">
                  Owner
                </span>
                <span className="min-w-0 flex-1 text-[17px] font-medium break-words text-gray-900">{clientName(car.clients)}</span>
                <ChevronRight className="size-5 shrink-0 text-neutral-400" />
              </Link>
            </dd>
          </div>
          <div className={ui.factRow}>
            <dt className="w-16 shrink-0 text-neutral-600">VIN</dt>
            <dd className="min-w-0 flex-1 text-[17px] font-medium break-all text-gray-900">{car.vin ?? 'None'}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4">
        <h2 className={ui.sectionTitle}>Job history</h2>
        {!hasTickets && <p className={ui.muted}>No jobs yet. Tap "New job for this car" to log the first one.</p>}
        {hasTickets && (
          // One row that scrolls sideways; the cut-off button at the edge shows there is more.
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`min-h-11 shrink-0 rounded-full px-4 text-[15px] whitespace-nowrap ${
                  filter === f ? 'bg-black font-semibold text-white' : 'bg-neutral-100 font-medium text-gray-900'
                }`}
              >
                {f === 'all' ? 'All' : STATUS_LABELS[f]} {countFor(f)}
              </button>
            ))}
          </div>
        )}
        {hasTickets && shown.length === 0 && <p className={ui.muted}>No jobs with this status.</p>}

        {/* A timeline: newest first, a dot per job joined by a line. */}
        <ol>
          {shown.map((t, i) => {
            const partCount = t.parts[0]?.count ?? 0
            const last = i === shown.length - 1
            return (
              <li key={t.id}>
                <Link
                  to={`/tickets/${t.id}`}
                  className="grid grid-cols-[1.25rem_1fr] gap-3 rounded-2xl active:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  <span aria-hidden="true" className="flex flex-col items-center">
                    <span className="mt-1.5 size-3 shrink-0 rounded-full bg-gray-900" />
                    {!last && <span className="w-0.5 flex-1 bg-neutral-200" />}
                  </span>
                  <span className="min-w-0 space-y-1.5 pb-6">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 text-[17px] font-semibold break-words text-gray-900">{t.job_name}</span>
                      <span className="shrink-0 text-[17px] font-semibold text-gray-900 tabular-nums">
                        {formatMoney(t.total_charged)}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-sm text-neutral-600">
                        {formatDate(t.job_date)}, {partCount} {partCount === 1 ? 'part' : 'parts'}
                      </span>
                      <StatusBadge status={t.status} />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <ConfirmSheet
        open={confirmOpen}
        title={`Delete ${carLabel(car)}?`}
        message="This can't be undone."
        confirmLabel="Delete car"
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      <BottomAction to={`/cars/${car.id}/tickets/new`} state={{ fromCar: true }}>
        New job for this car
      </BottomAction>
    </div>
  )
}
