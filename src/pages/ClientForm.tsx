import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { cleanText, errorText } from '../lib/format'
import { ui } from '../lib/ui'
import LoadError from '../components/LoadError'
import { useGoBack } from '../lib/nav'

export default function ClientForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  // From the new-job flow (/clients/new?next=ticket): after creating, go on to pick the new client's car.
  const [searchParams] = useSearchParams()
  const toTicket = !editing && searchParams.get('next') === 'ticket'
  const goBack = useGoBack(id ? `/clients/${id}` : toTicket ? '/tickets/new' : '/')

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(editing)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let ignore = false
    setLoading(true)
    setLoadError(null)
    supabase
      .from('clients')
      .select('first_name, last_name, phone')
      .eq('id', id)
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (ignore) return
          if (error) setLoadError(error.message)
          else if (!data) setNotFound(true)
          else {
            setFirstName(data.first_name)
            setLastName(data.last_name)
            setPhone(data.phone ?? '')
          }
          setLoading(false)
        },
        (err) => {
          if (ignore) return
          setLoadError(errorText(err))
          setLoading(false)
        },
      )
    return () => {
      ignore = true
    }
  }, [id, reload])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return
    const values = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: cleanText(phone),
    }
    if (!values.first_name || !values.last_name) {
      setError('First and last name are required.')
      return
    }
    setSaving(true)
    setError(null)
    // user_id is filled in by the database; never sent from here.
    let result
    try {
      result = id
        ? await supabase.from('clients').update(values).eq('id', id).select('id').single()
        : await supabase.from('clients').insert(values).select('id').single()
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
    else navigate(toTicket ? `/tickets/new?client=${result.data.id}` : `/clients/${result.data.id}`, { replace: true })
  }

  if (loading) return <p className={ui.muted}>Loading client…</p>
  if (loadError)
    return <LoadError message={`Couldn't load client: ${loadError}`} onRetry={() => setReload((n) => n + 1)} />
  if (notFound)
    return (
      <div className="space-y-3">
        <p className={ui.sectionTitle}>Client not found</p>
        <Link to="/" className={ui.link}>
          Back to clients
        </Link>
      </div>
    )

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h1 className={ui.pageTitle}>{editing ? 'Edit client' : 'New client'}</h1>

      <label className="block">
        <span className={ui.label}>First name</span>
        <input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          required
          autoComplete="off"
          autoCapitalize="words"
          className={ui.input}
        />
      </label>
      <label className="block">
        <span className={ui.label}>Last name</span>
        <input
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          required
          autoComplete="off"
          autoCapitalize="words"
          className={ui.input}
        />
      </label>
      <label className="block">
        <span className={ui.label}>
          Phone <span className="font-normal text-neutral-600">(optional)</span>
        </span>
        <input
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="off"
          className={ui.input}
        />
      </label>

      {error && <p className={ui.errorBox}>{error}</p>}

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className={`${ui.btnPrimary} flex-1`}>
          {saving ? 'Saving…' : 'Save client'}
        </button>
        <button type="button" onClick={goBack} className={ui.btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  )
}
