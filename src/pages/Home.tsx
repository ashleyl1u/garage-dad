import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { ClientWithCars } from '../lib/types'
import { searchClients } from '../lib/search'
import { carLabel, clientName, errorText } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'

export default function Home() {
  const [clients, setClients] = useState<ClientWithCars[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reload, setReload] = useState(0)

  // One query for all clients and their cars; search filters in the browser (fine under ~500 clients).
  useEffect(() => {
    let ignore = false
    setError(null)
    supabase
      .from('clients')
      .select('*, cars(*)')
      .order('last_name')
      .order('first_name')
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

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-3">
        <h1 className={ui.pageTitle}>Clients</h1>
        <Link to="/clients/new" className={ui.btnSecondary}>
          + Client
        </Link>
      </div>

      <label className="block">
        <span className="sr-only">Search clients</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, phone, VIN, make or model"
          className={ui.input}
          autoComplete="off"
        />
      </label>

      {error && <LoadError message={`Couldn't load clients: ${error}`} onRetry={() => setReload((n) => n + 1)} />}

      {!clients && !error && <p className={ui.muted}>Loading clients…</p>}

      {clients && clients.length === 0 && (
        <p className={ui.muted}>No clients yet. Tap "+ Client" to add the first one.</p>
      )}

      {clients && clients.length > 0 && results.length === 0 && (
        <p className={ui.muted}>No clients match "{query.trim()}".</p>
      )}

      <ul className="space-y-2">
        {results.map((c) => (
          <li key={c.id}>
            <Link to={`/clients/${c.id}`} className={ui.cardLink}>
              <span className="block font-semibold">{clientName(c)}</span>
              {c.phone && <span className="block text-sm text-gray-700">{c.phone}</span>}
              {c.cars.length > 0 && (
                <span className="mt-1 block text-sm text-gray-600">
                  {c.cars.map((car) => carLabel(car)).join(', ')}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      {/* Main action, at the bottom where a thumb reaches it. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-gray-200 bg-gray-50 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link to="/tickets/new" className={`${ui.btnPrimary} mx-auto flex w-full max-w-2xl`}>
          + New job
        </Link>
      </div>
    </div>
  )
}
