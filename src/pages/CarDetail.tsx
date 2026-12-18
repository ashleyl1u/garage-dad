import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Car, Client } from '../lib/types'
import { carLabel, clientName } from '../lib/format'
import { ui } from '../lib/ui'

type CarWithOwner = Car & { clients: Pick<Client, 'id' | 'first_name' | 'last_name'> }

export default function CarDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [car, setCar] = useState<CarWithOwner | null>(null)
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
      .from('cars')
      .select('*, clients(id, first_name, last_name)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (ignore) return
        if (error) setError(`Couldn't load car: ${error.message}`)
        else if (!data) setNotFound(true)
        else setCar(data as unknown as CarWithOwner)
        setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [id, reload])

  async function handleDelete() {
    if (!car) return
    if (!window.confirm(`Delete ${carLabel(car)}? This can't be undone.`)) return
    setDeleting(true)
    setError(null)
    const { error } = await supabase.from('cars').delete().eq('id', car.id)
    setDeleting(false)
    if (error) {
      setError(
        error.code === '23503'
          ? 'This car has jobs logged. Delete those first.'
          : `Couldn't delete: ${error.message}`,
      )
      return
    }
    navigate(`/clients/${car.client_id}`, { replace: true })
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
  if (!car)
    return (
      <div className={ui.errorBox}>
        <p>{error}</p>
        <button onClick={() => setReload((n) => n + 1)} className={`${ui.btnSecondary} mt-2`}>
          Try again
        </button>
      </div>
    )

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h1 className={ui.pageTitle}>{carLabel(car)}</h1>
          <Link to={`/clients/${car.clients.id}`} className={`${ui.link} inline-flex min-h-11 items-center`}>
            Owner: {clientName(car.clients)}
          </Link>
        </div>
        <dl className={`${ui.card} grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base`}>
          <dt className="text-gray-600">Year</dt>
          <dd>{car.year ?? '—'}</dd>
          <dt className="text-gray-600">Make</dt>
          <dd>{car.make}</dd>
          <dt className="text-gray-600">Model</dt>
          <dd>{car.model}</dd>
          <dt className="text-gray-600">VIN</dt>
          <dd className="break-all">{car.vin ?? '—'}</dd>
        </dl>
        <div className="flex gap-3">
          <Link to={`/cars/${car.id}/edit`} className={`${ui.btnSecondary} flex-1`}>
            Edit car
          </Link>
          <button onClick={handleDelete} disabled={deleting} className={ui.btnDanger}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
        {error && <p className={ui.errorBox}>{error}</p>}
      </section>

      <section className="space-y-2">
        <h2 className={ui.sectionTitle}>Job history</h2>
        <p className={ui.muted}>Jobs for this car will show here once tickets are added.</p>
      </section>
    </div>
  )
}
