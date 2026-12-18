import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { ClientWithCars } from '../lib/types'
import { searchClients } from '../lib/search'
import { carLabel, clientName, errorText } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import SearchBox from '../components/SearchBox'
import { ChevronRight, Plus } from '../components/Icons'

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
      <div className="space-y-5">
        <StepHeading step={2} sub={clientName(client)}>
          Which car?
        </StepHeading>
        {client.cars.length === 0 && <p className={ui.muted}>{clientName(client)} has no cars yet. Add one to log the job.</p>}
        <ul>
          {client.cars.map((car) => (
            <li key={car.id}>
              <Link to={`/cars/${car.id}/tickets/new`} className={ui.listRow}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold text-gray-900">{carLabel(car)}</span>
                  {car.vin && <span className="block text-sm break-all text-neutral-600">VIN {car.vin}</span>}
                </span>
                <ChevronRight className="size-5 shrink-0 text-neutral-400" />
              </Link>
            </li>
          ))}
        </ul>
        <Link to={`/clients/${client.id}/cars/new?next=ticket`} className={`${ui.btnAdd} gap-2`}>
          <Plus />
          New car
        </Link>
      </div>
    )
  }

  // Step 1: pick a client.
  return (
    <div className="space-y-5">
      <StepHeading step={1}>Who is the job for?</StepHeading>
      <SearchBox value={query} onChange={setQuery} autoFocus />
      {/* One add button, under the search box, so it is in view without scrolling however long the list. */}
      <Link to="/clients/new?next=ticket" className={`${ui.btnAdd} gap-2`}>
        <Plus />
        New client
      </Link>

      {clients.length === 0 && <p className={ui.muted}>No clients yet. Add the first one to log a job.</p>}
      {clients.length > 0 && results.length === 0 && (
        <p className={ui.muted}>No clients match "{query.trim()}".</p>
      )}

      <ul>
        {results.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setSearchParams({ client: c.id })} className={ui.listRow}>
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold text-neutral-700"
              >
                {initials(c)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold text-gray-900">{clientName(c)}</span>
                {c.phone && <span className="block text-sm text-neutral-600">{c.phone}</span>}
                {c.cars.length > 0 && (
                  <span className="block text-sm text-neutral-600">{c.cars.map((car) => carLabel(car)).join(', ')}</span>
                )}
              </span>
              <ChevronRight className="size-5 shrink-0 text-neutral-400" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** "Maria Santos" becomes "MS". */
function initials(c: { first_name: string; last_name: string }): string {
  return `${c.first_name.trim().charAt(0)}${c.last_name.trim().charAt(0)}`.toUpperCase()
}

/** The question for this step of the new-job flow, with which step it is. */
function StepHeading({ step, sub, children }: { step: 1 | 2; sub?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-neutral-600">Step {step} of 2</p>
      <h1 className={ui.pageTitle}>{children}</h1>
      {sub && <p className="text-[17px] text-gray-900">{sub}</p>}
    </div>
  )
}
