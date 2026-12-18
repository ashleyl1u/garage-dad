import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUS_LABELS, type Car, type Client, type TicketStatus } from '../lib/types'
import { carLabel, cleanText, clientName, errorText, todayLocal } from '../lib/format'
import { moneyInput, parseMoney } from '../lib/money'
import { statusBadge, ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { CarIcon, Check, Close, Person, Plus } from '../components/Icons'
import { useGoBack } from '../lib/nav'

type CarInfo = Pick<Car, 'id' | 'year' | 'make' | 'model'> & {
  clients: Pick<Client, 'id' | 'first_name' | 'last_name'>
}
/** A part row as typed. The id is made here for new rows, so saving the same row twice never duplicates it. */
type PartRow = { id: string; name: string; cost: string; supplier: string }
/** A part as stored in the database (cleaned values). */
type PartValues = { id: string; name: string; cost: number | null; supplier_name: string | null }
type TicketValues = {
  job_name: string
  status: TicketStatus
  total_charged: number | null
  job_date: string
  notes: string | null
}

const STATUSES = Object.keys(STATUS_LABELS) as TicketStatus[]

/** UUID v4. crypto.randomUUID only exists on https or localhost, so fall back for phone testing over the LAN. */
function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const emptyRow = (): PartRow => ({ id: newId(), name: '', cost: '', supplier: '' })

const samePart = (a: PartValues, b: PartValues) =>
  a.name === b.name && a.cost === b.cost && a.supplier_name === b.supplier_name

// Routes: /cars/:carId/tickets/new (create) and /tickets/:id/edit (edit).
export default function TicketForm() {
  const { id, carId } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  // Set by the car page's "+ Job" link: the car page is then already the page behind this form.
  const fromCar = (useLocation().state as { fromCar?: boolean } | null)?.fromCar === true
  const goBack = useGoBack(id ? `/tickets/${id}` : `/cars/${carId}`)

  const [car, setCar] = useState<CarInfo | null>(null)
  const [jobName, setJobName] = useState('')
  const [status, setStatus] = useState<TicketStatus>('complete')
  const [total, setTotal] = useState('')
  const [jobDate, setJobDate] = useState(todayLocal)
  const [notes, setNotes] = useState('')
  const [parts, setParts] = useState<PartRow[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suppliers, setSuppliers] = useState<string[]>([])
  // The saved part whose removal is being confirmed (asked inside its row, not in a browser pop-up).
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)

  // The ticket to update on Save: the one being edited, or one created by an earlier Save whose parts failed
  // and whose rollback also failed. Null means Save creates a new ticket.
  const ticketId = useRef<string | null>(id ?? null)
  // Parts as they are in the database right now, by id. Compared against the form on Save.
  const savedParts = useRef(new Map<string, PartValues>())

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setLoadError(null)
    setNotFound(false)
    const onFail = (err: unknown) => {
      if (!ignore) setLoadError(errorText(err))
    }
    const carFields = 'id, year, make, model, clients(id, first_name, last_name)'
    const load = id
      ? supabase
          .from('tickets')
          .select(`job_name, status, total_charged, job_date, notes, parts(id, name, cost, supplier_name), cars(${carFields})`)
          .eq('id', id)
          .order('created_at', { referencedTable: 'parts' })
          .maybeSingle()
          .then(({ data, error }) => {
            if (ignore) return
            if (error) return setLoadError(error.message)
            if (!data) return setNotFound(true)
            const t = data as unknown as TicketValues & { parts: PartValues[]; cars: CarInfo }
            setCar(t.cars)
            setJobName(t.job_name)
            setStatus(t.status)
            setTotal(moneyInput(t.total_charged))
            setJobDate(t.job_date)
            setNotes(t.notes ?? '')
            savedParts.current = new Map(t.parts.map((p) => [p.id, p]))
            setParts(
              t.parts.map((p) => ({ id: p.id, name: p.name, cost: moneyInput(p.cost), supplier: p.supplier_name ?? '' })),
            )
          }, onFail)
      : supabase
          .from('cars')
          .select(carFields)
          .eq('id', carId ?? '')
          .maybeSingle()
          .then(({ data, error }) => {
            if (ignore) return
            if (error) return setLoadError(error.message)
            if (!data) return setNotFound(true)
            setCar(data as unknown as CarInfo)
          }, onFail)
    load.then(() => {
      if (!ignore) setLoading(false)
    })
    return () => {
      ignore = true
    }
  }, [id, carId, reload])

  // Suppliers used before, offered as suggestions. A convenience only: if this fails the list stays empty.
  useEffect(() => {
    let ignore = false
    supabase
      .from('parts')
      .select('supplier_name')
      .not('supplier_name', 'is', null)
      .then(({ data }) => {
        if (ignore || !data) return
        const names = new Set(data.map((r) => (r.supplier_name as string).trim()).filter(Boolean))
        setSuppliers([...names].sort((a, b) => a.localeCompare(b)))
      })
    return () => {
      ignore = true
    }
  }, [])

  /**
   * Remove a part row. A part already saved asks first, inside its row, since Save then deletes it for good.
   * Not window.confirm: browsers can block those pop-ups silently, which made the ✕ do nothing.
   */
  function removePart(row: PartRow) {
    if (savedParts.current.has(row.id) && confirmRemove !== row.id) {
      setConfirmRemove(row.id)
      return
    }
    setConfirmRemove(null)
    setParts((rows) => rows.filter((r) => r.id !== row.id))
  }

  function updatePart(rowId: string, field: keyof Omit<PartRow, 'id'>, value: string) {
    setParts((rows) => rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)))
  }

  /** Check the form. Returns the cleaned values, or a list of problems. */
  function validate(): { ticket: TicketValues; parts: PartValues[] } | { errors: string[] } {
    const errors: string[] = []
    const name = jobName.trim()
    if (!name) errors.push('Job name is required.')
    const totalParsed = parseMoney(total)
    if (totalParsed === 'invalid') errors.push('Total charged must be an amount like 120 or 120.50.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jobDate)) errors.push('Pick a job date.')

    const partValues: PartValues[] = []
    parts.forEach((row, i) => {
      const n = row.name.trim()
      const c = row.cost.trim()
      const s = row.supplier.trim()
      if (!n && !c && !s) return // completely empty rows are ignored
      const cost = parseMoney(c)
      if (!n) errors.push(`Part ${i + 1}: add a name, or clear the row.`)
      if (cost === 'invalid') errors.push(`Part ${i + 1}: cost must be an amount like 45 or 45.99.`)
      if (n && cost !== 'invalid') partValues.push({ id: row.id, name: n, cost, supplier_name: cleanText(s) })
    })

    if (errors.length > 0 || totalParsed === 'invalid') return { errors }
    return {
      ticket: { job_name: name, status, total_charged: totalParsed, job_date: jobDate, notes: cleanText(notes) },
      parts: partValues,
    }
  }

  /**
   * Save the ticket and its parts. user_id is never sent; the database fills it in.
   * Create: insert the ticket, then all parts in one statement (all or nothing). If the parts fail, delete the
   * ticket again so nothing is half saved; if that delete fails too, remember the ticket so the next Save
   * updates it instead of creating a duplicate.
   * Update: update the ticket, then upsert new and changed parts in one statement, then delete removed parts.
   * This order never loses an existing part, and a retry after any failure finishes the job without duplicates.
   */
  async function save(ticket: TicketValues, partValues: PartValues[]): Promise<{ id: string } | { error: string }> {
    const existingId = ticketId.current

    if (!existingId) {
      const created = await supabase
        .from('tickets')
        .insert({ ...ticket, car_id: car!.id })
        .select('id')
        .single()
      if (created.error) return { error: `Couldn't save: ${created.error.message}` }
      const newTicketId = created.data.id as string
      if (partValues.length > 0) {
        const { error } = await supabase.from('parts').insert(partValues.map((p) => ({ ...p, ticket_id: newTicketId })))
        if (error) {
          const rollback = await supabase.from('tickets').delete().eq('id', newTicketId)
          if (rollback.error) {
            ticketId.current = newTicketId
            return { error: `The job was saved but its parts weren't (${error.message}). Tap Save to try again.` }
          }
          return { error: `Couldn't save the parts: ${error.message}. Nothing was saved.` }
        }
        partValues.forEach((p) => savedParts.current.set(p.id, p))
      }
      ticketId.current = newTicketId
      return { id: newTicketId }
    }

    const updated = await supabase.from('tickets').update(ticket).eq('id', existingId).select('id').single()
    if (updated.error) return { error: `Couldn't save the job: ${updated.error.message}` }

    const changed = partValues.filter((p) => {
      const old = savedParts.current.get(p.id)
      return !old || !samePart(old, p)
    })
    if (changed.length > 0) {
      const { error } = await supabase.from('parts').upsert(changed.map((p) => ({ ...p, ticket_id: existingId })))
      if (error) return { error: `The job details were saved, but not the parts: ${error.message}. Tap Save to try again.` }
      changed.forEach((p) => savedParts.current.set(p.id, p))
    }

    const keep = new Set(partValues.map((p) => p.id))
    const removed = [...savedParts.current.keys()].filter((partId) => !keep.has(partId))
    if (removed.length > 0) {
      const { error } = await supabase.from('parts').delete().in('id', removed)
      if (error) return { error: `Couldn't remove the deleted parts: ${error.message}. Tap Save to try again.` }
      removed.forEach((partId) => savedParts.current.delete(partId))
    }
    return { id: existingId }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!car || saving) return
    const checked = validate()
    if ('errors' in checked) {
      setError(checked.errors.join('\n'))
      return
    }
    setSaving(true)
    setError(null)
    let result: Awaited<ReturnType<typeof save>>
    try {
      result = await save(checked.ticket, checked.parts)
    } catch (err) {
      result = { error: `Couldn't save: ${errorText(err)}` }
    }
    setSaving(false)
    if ('error' in result) {
      setError(result.error)
      return
    }
    // After an edit, go back to the page it was opened from, so that page isn't in the history twice.
    if (editing) goBack()
    else if (fromCar) navigate(`/tickets/${result.id}`, { replace: true })
    else {
      // From the new-job flow: put the car page behind the new job, so Back goes to the car's history.
      navigate(`/cars/${car.id}`, { replace: true })
      navigate(`/tickets/${result.id}`)
    }
  }

  if (loading) return <p className={ui.muted}>Loading…</p>
  if (loadError) return <LoadError message={`Couldn't load: ${loadError}`} onRetry={() => setReload((n) => n + 1)} />
  if (notFound || !car)
    return (
      <div className="space-y-3">
        <p className={ui.sectionTitle}>{editing ? 'Job not found' : 'Car not found'}</p>
        <Link to="/" className={ui.link}>
          Back to clients
        </Link>
      </div>
    )

  return (
    // Bottom padding keeps the last field clear of the Save bar fixed to the bottom of the screen.
    <form onSubmit={handleSubmit} noValidate className="space-y-5 pb-32">
      {/* The header already shows "New job" or "Edit job"; this names the page for screen readers. */}
      <h1 className="sr-only">{editing ? 'Edit job' : 'New job'}</h1>
      {/* Which car this job is for, so it can't be logged against the wrong one. */}
      <div className="space-y-3">
        <p className="text-[28px] leading-tight font-semibold tracking-tight break-words text-gray-900">{carLabel(car)}</p>
        <div className="flex flex-wrap gap-2">
          <Link to={`/cars/${car.id}`} className={ui.chip}>
            <CarIcon />
            Car history
          </Link>
          <Link to={`/clients/${car.clients.id}`} className={ui.chip}>
            <Person />
            {clientName(car.clients)}
          </Link>
        </div>
      </div>

      <label className="block">
        <span className={ui.label}>Job name</span>
        <input
          value={jobName}
          onChange={(e) => setJobName(e.target.value)}
          required
          autoComplete="off"
          autoCapitalize="sentences"
          placeholder="e.g. Front brake pads"
          className={ui.input}
        />
      </label>

      <fieldset>
        <legend className={ui.label}>Status</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {STATUSES.map((s) => {
            const on = status === s
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => setStatus(s)}
                className={`${ui.option} ${on ? `${statusBadge[s]} font-semibold` : ui.optionOff}`}
              >
                {on && <Check className="size-4" />}
                {STATUS_LABELS[s]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="block min-w-0">
          <span className={ui.label}>
            Total charged <span className="font-normal text-neutral-600">(optional)</span>
          </span>
          <MoneyInput value={total} onChange={setTotal} />
        </label>
        <label className="block min-w-0">
          <span className={ui.label}>Date</span>
          <input
            type="date"
            value={jobDate}
            onChange={(e) => setJobDate(e.target.value)}
            required
            className={ui.inputDate}
          />
        </label>
      </div>

      <section className="space-y-2">
        <h2 className={ui.sectionTitle}>Parts</h2>
        {parts.length > 0 && (
          <ul className="space-y-2">
            {parts.map((row, i) => (
              <li key={row.id} className="space-y-3 rounded-3xl border border-neutral-200 bg-white p-4">
                <div className="flex items-end gap-2">
                  <label className="block flex-1">
                    <span className={ui.label}>Part {i + 1}</span>
                    <input
                      value={row.name}
                      onChange={(e) => updatePart(row.id, 'name', e.target.value)}
                      autoComplete="off"
                      autoCapitalize="sentences"
                      placeholder="Name"
                      className={ui.input}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removePart(row)}
                    aria-label={`Remove part ${i + 1}`}
                    aria-expanded={confirmRemove === row.id}
                    className={ui.btnRemove}
                  >
                    <Close className="size-5" />
                  </button>
                </div>
                {confirmRemove === row.id && (
                  <div role="alert" className="space-y-2 rounded-2xl border border-red-200 bg-red-50 p-3">
                    <p className="text-base text-red-900">
                      Remove the part "{row.name.trim() || savedParts.current.get(row.id)?.name}"? It is deleted when
                      you save the job.
                    </p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => removePart(row)} className={`${ui.btnDanger} flex-1`}>
                        Remove part
                      </button>
                      <button type="button" onClick={() => setConfirmRemove(null)} className={`${ui.btnSecondary} flex-1`}>
                        Keep it
                      </button>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-[2fr_3fr] gap-2">
                  <label className="block">
                    <span className={ui.label}>Cost</span>
                    <MoneyInput value={row.cost} onChange={(v) => updatePart(row.id, 'cost', v)} />
                  </label>
                  <label className="block">
                    <span className={ui.label}>Supplier</span>
                    <input
                      value={row.supplier}
                      onChange={(e) => updatePart(row.id, 'supplier', e.target.value)}
                      list="supplier-list"
                      autoComplete="off"
                      autoCapitalize="words"
                      className={ui.input}
                    />
                  </label>
                </div>
              </li>
            ))}
          </ul>
        )}
        <datalist id="supplier-list">
          {suppliers.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <button type="button" onClick={() => setParts((rows) => [...rows, emptyRow()])} className={`${ui.btnAdd} gap-2`}>
          <Plus />
          Add part
        </button>
      </section>

      <label className="block">
        <span className={ui.label}>
          Notes <span className="font-normal text-neutral-600">(optional)</span>
        </span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          autoCapitalize="sentences"
          className={`${ui.input} py-2`}
        />
      </label>

      {/* Save is always in reach, and any error shows right above it. */}
      <div className={ui.bottomBar}>
        <div className="mx-auto max-w-2xl space-y-2">
          {error && (
            <p role="alert" className={`${ui.errorBox} max-h-32 overflow-y-auto whitespace-pre-line`}>
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={`${ui.btnPrimary} flex-1`}>
              {saving ? 'Saving…' : 'Save job'}
            </button>
            <button type="button" onClick={goBack} className={ui.btnSecondary}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}

/** An amount input with a "$" in front. Keeps the typed text as is; parseMoney checks it on Save. */
function MoneyInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <span className="relative block">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg text-neutral-600">
        $
      </span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        className={ui.inputMoney}
      />
    </span>
  )
}
