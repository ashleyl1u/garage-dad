import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Client } from '../lib/types'
import { cleanText, clientName, errorText } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { useGoBack } from '../lib/nav'

type Owner = Pick<Client, 'id' | 'first_name' | 'last_name'>

/** Empty year is null; otherwise a whole number from 1900 to 2100, or 'invalid'. */
function parseYear(s: string): number | null | 'invalid' {
  const t = s.trim()
  if (t === '') return null
  if (!/^\d{4}$/.test(t)) return 'invalid'
  const n = Number(t)
  return n >= 1900 && n <= 2100 ? n : 'invalid'
}

// Routes: /clients/:clientId/cars/new (create) and /cars/:id/edit (edit). A car's client never changes.
export default function CarForm() {
  const { id, clientId } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  // From the new-job flow (?next=ticket): after creating, open the ticket form for the new car.
  const [searchParams] = useSearchParams()
  const toTicket = !editing && searchParams.get('next') === 'ticket'
  const goBack = useGoBack(id ? `/cars/${id}` : `/clients/${clientId}`)

  const [owner, setOwner] = useState<Owner | null>(null)
  const [year, setYear] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [vin, setVin] = useState('')
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setLoadError(null)
    setNotFound(false)
    const onFail = (err: unknown) => {
      if (!ignore) setLoadError(errorText(err))
    }
    const load = id
      ? supabase
          .from('cars')
          .select('year, make, model, vin, clients(id, first_name, last_name)')
          .eq('id', id)
          .maybeSingle()
          .then(({ data, error }) => {
            if (ignore) return
            if (error) return setLoadError(error.message)
            if (!data) return setNotFound(true)
            const car = data as unknown as { year: number | null; make: string; model: string; vin: string | null; clients: Owner }
            setOwner(car.clients)
            setYear(car.year?.toString() ?? '')
            setMake(car.make)
            setModel(car.model)
            setVin(car.vin ?? '')
          }, onFail)
      : supabase
          .from('clients')
          .select('id, first_name, last_name')
          .eq('id', clientId ?? '')
          .maybeSingle()
          .then(({ data, error }) => {
            if (ignore) return
            if (error) return setLoadError(error.message)
            if (!data) return setNotFound(true)
            setOwner(data as Owner)
          }, onFail)
    load.then(() => {
      if (!ignore) setLoading(false)
    })
    return () => {
      ignore = true
    }
  }, [id, clientId, reload])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!owner || saving) return
    const parsedYear = parseYear(year)
    if (parsedYear === 'invalid') {
      setError('Year must be a 4-digit year from 1900 to 2100, or left empty.')
      return
    }
    const values = {
      year: parsedYear,
      make: make.trim(),
      model: model.trim(),
      vin: cleanText(vin)?.toUpperCase() ?? null,
    }
    if (!values.make || !values.model) {
      setError('Make and model are required.')
      return
    }
    setSaving(true)
    setError(null)
    // user_id is filled in by the database; never sent from here.
    let result
    try {
      result = id
        ? await supabase.from('cars').update(values).eq('id', id).select('id').single()
        : await supabase
            .from('cars')
            .insert({ ...values, client_id: owner.id })
            .select('id')
            .single()
    } catch (err) {
      setSaving(false)
      setError(`Couldn't save: ${errorText(err)}`)
      return
    }
    setSaving(false)
    if (result.error) {
      setError(`Couldn't save: ${result.error.message}`)
      return
    }
    // After an edit, go back to the page it was opened from, so that page isn't in the history twice.
    if (editing) goBack()
    else navigate(toTicket ? `/cars/${result.data.id}/tickets/new` : `/cars/${result.data.id}`, { replace: true })
  }

  if (loading) return <p className={ui.muted}>Loading…</p>
  if (loadError) return <LoadError message={`Couldn't load: ${loadError}`} onRetry={() => setReload((n) => n + 1)} />
  if (notFound || !owner)
    return (
      <div className="space-y-3">
        <p className={ui.sectionTitle}>{editing ? 'Car not found' : 'Client not found'}</p>
        <Link to="/" className={ui.link}>
          Back to clients
        </Link>
      </div>
    )

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <h1 className={ui.pageTitle}>{editing ? 'Edit car' : 'New car'}</h1>
        <p className={ui.muted}>Owner: {clientName(owner)}</p>
      </div>

      <label className="block">
        <span className={ui.label}>
          Year <span className="font-normal text-neutral-600">(optional)</span>
        </span>
        <input
          inputMode="numeric"
          maxLength={4}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          autoComplete="off"
          className={ui.input}
        />
      </label>
      <label className="block">
        <span className={ui.label}>Make</span>
        <input
          value={make}
          onChange={(e) => setMake(e.target.value)}
          required
          autoComplete="off"
          autoCapitalize="words"
          className={ui.input}
        />
      </label>
      <label className="block">
        <span className={ui.label}>Model</span>
        <input
          value={model}
          onChange={(e) => setModel(e.target.value)}
          required
          autoComplete="off"
          autoCapitalize="words"
          className={ui.input}
        />
      </label>
      <label className="block">
        <span className={ui.label}>
          VIN <span className="font-normal text-neutral-600">(optional)</span>
        </span>
        <input
          value={vin}
          onChange={(e) => setVin(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className={`${ui.input} uppercase`}
        />
      </label>

      {error && <p className={ui.errorBox}>{error}</p>}

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={`${ui.btnPrimary} flex-1`}>
          {saving ? 'Saving…' : 'Save car'}
        </button>
        <button type="button" onClick={goBack} className={ui.btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  )
}
