import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { ClientWithCars } from '../lib/types'
import { searchClients } from '../lib/search'
import { carLabel, clientName, errorText } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'

// Route: /tickets/new. Step 1 picks a client; step 2 (/tickets/new?client=<id>) picks one of their cars,
// which opens the ticket form. The step lives in the URL so the phone's back button goes back a step.
export default function NewTicket() {
  const [searchParams, setSearchParams] = useSearchParams()
  const clientId = searchParams.get('client')
  const [clients, setClients] = useState<ClientWithCars[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let ignore = false
    setError(null)
    supabase
      .from('clients')
      .select('*, cars(*)')
      .order('last_name')
      .order('first_name')
      .order('created_at', { referencedTable: 'cars' })
      .then(
        ({ data, error }) => {
          if (ignore) return
          if (error) setError(error.message)
          else setClients(data as ClientWithCars[])
        },
        (err) => {
          if (!ignore) setError(errorText(err))
        },
      )
    return () => {
      ignore = true
    }
  }, [reload])

  const results = useMemo(() => (clients ? searchClients(clients, query) : []), [clients, query])

  if (error) return <LoadError message={`Couldn't load clients: ${error}`} onRetry={() => setReload((n) => n + 1)} />
  if (!clients) return <p className={ui.muted}>Loading clients…</p>

  // Step 2: pick a car.
  if (clientId) {
    const client = clients.find((c) => c.id === clientId)
    if (!client)
      return (
        <div className="space-y-3">
          <p className={ui.sectionTitle}>Client not found</p>
          <Link to="/tickets/new" className={ui.link}>
            Pick another client
          </Link>
        </div>
      )
    return (
      <div className="space-y-4">
        <div>
          <h1 className={ui.pageTitle}>New job</h1>
          <p className={ui.muted}>Which car for {clientName(client)}?</p>
        </div>
        {client.cars.length === 0 && <p className={ui.muted}>This client has no cars yet.</p>}
        <ul className="space-y-2">
          {client.cars.map((car) => (
            <li key={car.id}>
              <Link to={`/cars/${car.id}/tickets/new`} className={ui.cardLink}>
                <span className="block font-semibold">{carLabel(car)}</span>
                {car.vin && <span className="block text-sm text-gray-600">VIN {car.vin}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <Link to={`/clients/${client.id}/cars/new?next=ticket`} className={`${ui.btnSecondary} w-full`}>
          + New car
        </Link>
      </div>
    )
  }

  // Step 1: pick a client.
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className={ui.pageTitle}>New job</h1>
        <Link to="/clients/new?next=ticket" className={ui.btnSecondary}>
          + New client
        </Link>
      </div>
      <label className="block">
        <span className={ui.label}>Which client?</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, phone, VIN, make or model"
          className={ui.input}
          autoComplete="off"
          autoFocus
        />
      </label>

      {clients.length === 0 && <p className={ui.muted}>No clients yet. Tap "+ New client" to add one.</p>}
      {clients.length > 0 && results.length === 0 && (
        <p className={ui.muted}>No clients match "{query.trim()}".</p>
      )}

      <ul className="space-y-2">
        {results.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => setSearchParams({ client: c.id })}
              className={`${ui.cardLink} w-full text-left`}
            >
              <span className="block font-semibold">{clientName(c)}</span>
              {c.phone && <span className="block text-sm text-gray-700">{c.phone}</span>}
              {c.cars.length > 0 && (
                <span className="mt-1 block text-sm text-gray-600">
                  {c.cars.map((car) => carLabel(car)).join(', ')}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
