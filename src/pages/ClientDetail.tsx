import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Car, Client } from '../lib/types'
import { carLabel, clientName, errorText, formatDate, formatPhone, todayLocal } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { ChevronRight, Pencil, Phone, Trash } from '../components/Icons'
import BottomAction from '../components/BottomAction'
import HeaderActions from '../components/HeaderActions'
import ActionsMenu from '../components/ActionsMenu'
import ConfirmSheet from '../components/ConfirmSheet'
import { useGoBack } from '../lib/nav'

/** A car with only its most recent job's date, ignoring future bookings (an empty list if none). */
type CarWithLastJob = Car & { tickets: { job_date: string }[] }

export default function ClientDetail() {
  const { id } = useParams()
  const goBack = useGoBack('/')
  const [client, setClient] = useState<Client | null>(null)
  const [cars, setCars] = useState<CarWithLastJob[]>([])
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
      supabase.from('clients').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('cars')
        .select('*, tickets(job_date)')
        .eq('client_id', id)
        .order('created_at')
        .lte('tickets.job_date', todayLocal())
        .order('job_date', { ascending: false, referencedTable: 'tickets' })
        .limit(1, { referencedTable: 'tickets' }),
    ]).then(([clientRes, carsRes]) => {
      if (ignore) return
      const err = clientRes.error ?? carsRes.error
      if (err) setError(`Couldn't load client: ${err.message}`)
      else if (!clientRes.data) setNotFound(true)
      else {
        setClient(clientRes.data as Client)
        setCars((carsRes.data ?? []) as CarWithLastJob[])
      }
      setLoading(false)
    }).catch((err) => {
      if (ignore) return
      setError(`Couldn't load client: ${errorText(err)}`)
      setLoading(false)
    })
    return () => {
      ignore = true
    }
  }, [id, reload])

  // Runs when Delete client is tapped in the slide-up question.
  async function handleDelete() {
    if (!client || deleting) return
    setDeleting(true)
    setDeleteError(null)
    let result
    try {
      result = await supabase.from('clients').delete().eq('id', client.id)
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
          ? 'This client still has cars. Delete their cars first.'
          : `Couldn't delete: ${error.message}`,
      )
      return
    }
    goBack()
  }

  if (loading) return <p className={ui.muted}>Loading client…</p>
  if (notFound)
    return (
      <div className="space-y-3">
        <p className={ui.sectionTitle}>Client not found</p>
        <Link to="/" className={ui.link}>
          Back to clients
        </Link>
      </div>
    )
  if (!client) return <LoadError message={error ?? "Couldn't load client."} onRetry={() => setReload((n) => n + 1)} />

  const hasCars = cars.length > 0

  return (
    <div className="space-y-6 pb-28">
      <HeaderActions>
        <ActionsMenu
          label="Client actions"
          items={[
            { label: 'Edit client', icon: <Pencil />, to: `/clients/${client.id}/edit` },
            {
              label: 'Delete client',
              icon: <Trash />,
              danger: true,
              disabledReason: hasCars ? 'Delete their cars first' : undefined,
              onSelect: () => {
                setDeleteError(null)
                setConfirmOpen(true)
              },
            },
          ]}
        />
      </HeaderActions>

      <section className="space-y-4">
        <h1 className={`${ui.pageTitle} break-words`}>{clientName(client)}</h1>
        <div className="flex items-center gap-3 rounded-3xl bg-neutral-100 py-3.5 pr-3.5 pl-5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-neutral-600">Phone</span>
            <span className="block text-lg font-semibold break-words text-gray-900">{client.phone ? formatPhone(client.phone) : 'No phone number'}</span>
          </span>
          {client.phone && (
            <a
              href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}
              aria-label={`Call ${clientName(client)}`}
              className={ui.btnIconPrimary}
            >
              <Phone className="size-6" />
            </a>
          )}
        </div>
      </section>

      <section>
        <h2 className={`${ui.sectionTitle} pb-2`}>Cars</h2>
        {!hasCars && <p className={ui.muted}>No cars yet.</p>}
        <ul>
          {cars.map((car) => (
            <li key={car.id}>
              <Link to={`/cars/${car.id}`} className={ui.listRow}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold text-gray-900">{carLabel(car)}</span>
                  {car.vin && <span className="block text-sm break-all text-neutral-600">VIN {car.vin}</span>}
                  <span className="block text-sm text-neutral-600">
                    {car.tickets[0] ? `Last job ${formatDate(car.tickets[0].job_date)}` : 'No jobs yet'}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-neutral-400" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <BottomAction to={`/clients/${client.id}/cars/new`}>New car</BottomAction>

      <ConfirmSheet
        open={confirmOpen}
        title={`Delete ${clientName(client)}?`}
        message="This can't be undone."
        confirmLabel="Delete client"
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
