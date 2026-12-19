import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { ClientWithCars } from '../lib/types'
import { searchClients } from '../lib/search'
import { carLabel, clientName, errorText, formatPhone, thisWeekLocal, todayLocal } from '../lib/format'
import { ui } from '../lib/ui'
import { daysSince, getLastExport, getReminderHiddenUntil, hideReminder, showReminder } from '../lib/lastExport'
import LoadError from '../components/LoadError'
import BottomAction from '../components/BottomAction'
import SearchBox from '../components/SearchBox'
import ActionsMenu from '../components/ActionsMenu'
import { ChevronRight, Gear, Plus, SignOut } from '../components/Icons'

export default function Home() {
  const [clients, setClients] = useState<ClientWithCars[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reload, setReload] = useState(0)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  async function signOut() {
    setSignOutError(null)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) setSignOutError(error.message)
    } catch (err) {
      setSignOutError(errorText(err))
    }
  }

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
    <div className="space-y-5 pb-28">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-neutral-600">Garage Tracker</p>
        <ActionsMenu
          label="Menu"
          items={[
            { label: 'Settings', icon: <Gear />, to: '/settings' },
            { label: 'Sign out', icon: <SignOut />, onSelect: signOut },
          ]}
        />
      </div>
      {signOutError && <p className={ui.errorBox}>Couldn't sign out: {signOutError}</p>}
      <BackupReminder />

      <h1 className="text-[2rem] leading-tight font-semibold tracking-tight text-gray-900">
        Find a client
        <span className="block text-neutral-500">or log a job.</span>
      </h1>

      <div className="flex items-center gap-3">
        <SearchBox value={query} onChange={setQuery} />
        <Link to="/clients/new" aria-label="New client" className={ui.btnIconPrimary}>
          <Plus className="size-6" />
        </Link>
      </div>

      <JobCounts />

      <section>
        <div className="flex items-baseline justify-between pb-2">
          <h2 className={ui.sectionTitle}>Clients</h2>
          {clients && clients.length > 0 && <span className="text-neutral-600">{clients.length}</span>}
        </div>

        {error && <LoadError message={`Couldn't load clients: ${error}`} onRetry={() => setReload((n) => n + 1)} />}
        {!clients && !error && <p className={ui.muted}>Loading clients…</p>}
        {clients && clients.length === 0 && <p className={ui.muted}>No clients yet. Tap + to add the first one.</p>}
        {clients && clients.length > 0 && results.length === 0 && (
          <p className={ui.muted}>No clients match "{query.trim()}".</p>
        )}

        <ul>
          {results.map((c) => (
            <li key={c.id}>
              <Link to={`/clients/${c.id}`} className={ui.listRow}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold text-gray-900">{clientName(c)}</span>
                  {c.phone && <span className="block text-sm text-neutral-600">{formatPhone(c.phone)}</span>}
                  {c.cars.length > 0 && (
                    <span className="block text-sm text-neutral-600">{c.cars.map((car) => carLabel(car)).join(', ')}</span>
                  )}
                </span>
                <ChevronRight className="size-5 shrink-0 text-neutral-400" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Main action, at the bottom where a thumb reaches it. */}
      <BottomAction to="/tickets/new">New job</BottomAction>
    </div>
  )
}

/** Shown when this device has never exported a backup, or not for 7 days (see lastExport.ts). */
function BackupReminder() {
  // Read once when Home opens; coming back from Settings after an export opens Home again.
  const [last] = useState(() => getLastExport())
  const [visible, setVisible] = useState(() => showReminder(last, getReminderHiddenUntil()))
  if (!visible) return null
  return (
    <div className={ui.warnBox} role="status">
      <p className="font-medium">
        {last ? `No backup in ${daysSince(last)} days on this device.` : 'No backup yet on this device.'}
      </p>
      <div className="mt-2 flex gap-2">
        <Link to="/settings" className={ui.btnSecondary}>
          Back up now
        </Link>
        {/* Hides it for 7 days on this device (e.g. a phone, when backups are made on the computer). */}
        <button
          type="button"
          onClick={() => {
            hideReminder()
            setVisible(false)
          }}
          className={ui.btnSecondary}
        >
          Ignore
        </button>
      </div>
    </div>
  )
}

/** Two cards: jobs dated today and jobs dated this week (Monday to Sunday), any status. */
function JobCounts() {
  const [counts, setCounts] = useState<{ today: number; week: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let ignore = false
    setFailed(false)
    const week = thisWeekLocal()
    // head: true asks only for the number of rows, not the rows themselves.
    const count = () => supabase.from('tickets').select('id', { count: 'exact', head: true })
    Promise.all([count().eq('job_date', todayLocal()), count().gte('job_date', week.start).lte('job_date', week.end)])
      .then(([today, thisWeek]) => {
        if (ignore) return
        if (today.error || thisWeek.error) setFailed(true)
        else setCounts({ today: today.count ?? 0, week: thisWeek.count ?? 0 })
      })
      .catch(() => {
        if (!ignore) setFailed(true)
      })
    return () => {
      ignore = true
    }
  }, [reload])

  if (failed)
    return (
      <div className={`${ui.errorBox} flex items-center justify-between gap-3`}>
        <span>Couldn't load the job counts.</span>
        <button type="button" onClick={() => setReload((n) => n + 1)} className={ui.btnSecondary}>
          Try again
        </button>
      </div>
    )

  return (
    <div className="grid grid-cols-2 gap-3">
      <CountCard value={counts?.today} label="Jobs today" />
      <CountCard value={counts?.week} label="Jobs this week" />
    </div>
  )
}

function CountCard({ value, label }: { value: number | undefined; label: string }) {
  return (
    <div className={ui.card}>
      <p className="text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">{value ?? '…'}</p>
      <p className="text-sm text-neutral-600">{label}</p>
    </div>
  )
}
