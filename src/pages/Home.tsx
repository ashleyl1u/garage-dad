import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'

export default function Home() {
  const { session } = useAuth()
  const [status, setStatus] = useState<string>('Checking database connection…')

  // Temporary check: proves login, permissions and security rules work together.
  useEffect(() => {
    supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .then(({ count, error }) => {
        setStatus(error ? `Database error: ${error.message}` : `Database connected. Clients: ${count ?? 0}`)
      })
  }, [])

  return (
    <main className="mx-auto max-w-2xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Garage Tracker</h1>
        <button
          onClick={() => supabase.auth.signOut()}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm"
        >
          Sign out
        </button>
      </header>
      <p className="text-sm text-gray-600">Signed in as {session?.user.email}</p>
      <p className="mt-4 rounded-lg bg-white p-4 text-sm shadow-sm">{status}</p>
      <p className="mt-6 text-gray-500">Next up: clients, cars and tickets.</p>
    </main>
  )
}
