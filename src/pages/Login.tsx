import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { errorText } from '../lib/format'
import { ui } from '../lib/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } catch (err) {
      setError(`Couldn't sign in: ${errorText(err)}`)
    }
    setBusy(false)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <h1 className={`${ui.pageTitle} mb-6`}>Garage Tracker</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className={ui.label}>Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={ui.input}
          />
        </label>
        <label className="block">
          <span className={ui.label}>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={ui.input}
          />
        </label>
        {error && <p className={ui.errorBox}>{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className={`${ui.btnPrimary} w-full`}
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
