import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Car, Client, Part, Ticket } from '../lib/types'
import { carLabel, clientName, formatDate, errorText } from '../lib/format'
import { formatMoney } from '../lib/money'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import HeaderActions from '../components/HeaderActions'
import ActionsMenu from '../components/ActionsMenu'
import ConfirmSheet from '../components/ConfirmSheet'
import { Pencil, Trash } from '../components/Icons'
import { useGoBack } from '../lib/nav'
import StatusSelect from '../components/StatusSelect'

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
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [fieldError, setFieldError] = useState<string | null>(null)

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

  // The status and date as last saved, to put back if a later save fails.
  const saved = useRef<Pick<Ticket, 'status' | 'job_date'> | null>(null)
  // Saves run one after another, in the order they were made.
  const queue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    if (ticket && !saved.current) saved.current = { status: ticket.status, job_date: ticket.job_date }
  }, [ticket])

  // Saves a status or date changed on this page straight away. Shows it at once; if the save fails, puts the
  // last saved value back and says so.
  function saveField(patch: Pick<Ticket, 'status'> | Pick<Ticket, 'job_date'>) {
    if (!ticket) return
    const ticketId = ticket.id
    setTicket((t) => (t ? { ...t, ...patch } : t))
    setFieldError(null)
    queue.current = queue.current.then(async () => {
      let failure: string | null = null
      try {
        const { error } = await supabase.from('tickets').update(patch).eq('id', ticketId)
        if (error) failure = error.message
      } catch (err) {
        failure = errorText(err)
      }
      if (failure) {
        const back = 'status' in patch ? { status: saved.current!.status } : { job_date: saved.current!.job_date }
        setTicket((t) => (t ? { ...t, ...back } : t))
        setFieldError(`Couldn't save the ${'status' in patch ? 'status' : 'date'}: ${failure}`)
      } else {
        saved.current = { ...saved.current!, ...patch }
      }
    })
  }

  // The date as it is being typed or picked. It is saved once it is a whole date, shortly after the last change
  // or when the field is left, so a half-typed date (year "0002") is never saved.
  const [dateDraft, setDateDraft] = useState<string | null>(null)
  const dateTimer = useRef<number | undefined>(undefined)
  const ticketRef = useRef(ticket)
  ticketRef.current = ticket

  function commitDate(value: string | null) {
    window.clearTimeout(dateTimer.current)
    const t = ticketRef.current
    if (!t || !value || !isWholeDate(value) || value === t.job_date) return
    saveField({ job_date: value })
  }

  useEffect(() => () => window.clearTimeout(dateTimer.current), [])

  // Runs when Delete job is tapped in the slide-up question.
  async function handleDelete() {
    if (!ticket || deleting) return
    setDeleting(true)
    setDeleteError(null)
    // Parts are removed by the database (on delete cascade).
    let result
    try {
      result = await supabase.from('tickets').delete().eq('id', ticket.id)
    } catch (err) {
      setDeleting(false)
      setDeleteError(`Couldn't delete: ${errorText(err)}`)
      return
    }
    setDeleting(false)
    const { error } = result
    if (error) {
      setDeleteError(`Couldn't delete: ${error.message}`)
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
      <HeaderActions>
        <ActionsMenu
          label="Job actions"
          items={[
            { label: 'Edit job', icon: <Pencil />, to: `/tickets/${ticket.id}/edit` },
            {
              label: 'Delete job',
              icon: <Trash />,
              danger: true,
              onSelect: () => {
                setDeleteError(null)
                setConfirmOpen(true)
              },
            },
          ]}
        />
      </HeaderActions>

      <section className="space-y-3">
        <div>
          <h1 className={`${ui.pageTitle} break-words`}>{ticket.job_name}</h1>
          <p className="mt-1.5 text-[17px] text-neutral-700">{carLabel(car)}</p>
          <p className="text-[17px] text-neutral-700">{clientName(car.clients)}</p>
        </div>
        <dl className="divide-y divide-neutral-200 rounded-3xl border border-neutral-200">
          <div className={ui.factRow}>
            <dt className="text-neutral-600">Status</dt>
            <dd>
              <StatusSelect value={ticket.status} onChange={(status) => saveField({ status })} />
            </dd>
          </div>
          <div className={ui.factRow}>
            <dt>
              <label htmlFor="job-date" className="text-neutral-600">
                Date
              </label>
            </dt>
            <dd>
              {/* Grey means it can be changed: tapping opens the phone's date picker, and a new date saves straight away. */}
              <input
                id="job-date"
                type="date"
                value={dateDraft ?? ticket.job_date}
                onChange={(e) => {
                  const value = e.target.value
                  setDateDraft(value)
                  window.clearTimeout(dateTimer.current)
                  if (isWholeDate(value)) dateTimer.current = window.setTimeout(() => commitDate(value), 800)
                }}
                onBlur={() => {
                  commitDate(dateDraft)
                  setDateDraft(null)
                }}
                className={ui.inlineDate}
              />
            </dd>
          </div>
          <div className={ui.factRow}>
            <dt className="text-neutral-600">Total charged</dt>
            <dd className="text-[22px] font-semibold tabular-nums">{formatMoney(ticket.total_charged)}</dd>
          </div>
        </dl>
        {fieldError && (
          <p role="alert" className={ui.errorBox}>
            {fieldError}
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className={ui.sectionTitle}>Parts{ticket.parts.length > 0 && ` (${ticket.parts.length})`}</h2>
        {ticket.parts.length === 0 ? (
          <p className={ui.muted}>No parts.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 rounded-3xl border border-neutral-200 bg-white">
            {ticket.parts.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3 p-3">
                <span className="min-w-0">
                  <span className="block break-words">{p.name}</span>
                  {p.supplier_name && <span className="block text-sm text-neutral-600">{p.supplier_name}</span>}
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
          <p className="break-words whitespace-pre-wrap text-gray-900">{ticket.notes}</p>
        ) : (
          <p className={ui.muted}>No notes.</p>
        )}
      </section>

      <ConfirmSheet
        open={confirmOpen}
        title={`Delete "${ticket.job_name}"?`}
        message={`The job on ${formatDate(ticket.job_date)} and its parts are deleted. This can't be undone.`}
        confirmLabel="Delete job"
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

// A complete YYYY-MM-DD date from 1900 on (a date field gives partial years like "0002" while one is typed).
function isWholeDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number(value.slice(0, 4)) >= 1900
}
