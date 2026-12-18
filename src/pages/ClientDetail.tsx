import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Car, Client } from '../lib/types'
import { carLabel, clientName, errorText, formatDate, todayLocal } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { ChevronRight, Plus } from '../components/Icons'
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

  async function handleDelete() {
    if (!client || deleting) return
    if (!window.confirm(`Delete ${clientName(client)}? This can't be undone.`)) return
    setDeleting(true)
    setError(null)
    let result
    try {
      result = await supabase.from('clients').delete().eq('id', client.id)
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
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className={ui.pageTitle}>{clientName(client)}</h1>
        {client.phone ? (
          <a href={`tel:${client.phone.replace(/[^\d+]/g, '')}`} className={`${ui.btnSecondary} w-full`}>
            Call {client.phone}
          </a>
        ) : (
          <p className={ui.muted}>No phone number</p>
        )}
        <div className="flex gap-3">
          <Link to={`/clients/${client.id}/edit`} className={`${ui.btnSecondary} flex-1`}>
            Edit client
          </Link>
          <button onClick={handleDelete} disabled={deleting || hasCars} className={ui.btnDanger}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
        {hasCars && <p className={ui.muted}>To delete this client, delete their cars first.</p>}
        {error && <p className={ui.errorBox}>{error}</p>}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className={ui.sectionTitle}>Cars</h2>
          <Link to={`/clients/${client.id}/cars/new`} className={`${ui.btnPrimary} gap-1.5`}>
            <Plus />
            Car
          </Link>
        </div>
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
    </div>
  )
}
