import { Link, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Layout() {
  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-2">
        <Link to="/" className="flex min-h-11 items-center text-lg font-semibold">
          Garage Tracker
        </Link>
        <button
          onClick={() => supabase.auth.signOut()}
          className="min-h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium"
        >
          Sign out
        </button>
      </header>
      <main className="p-4">
        <Outlet />
      </main>
    </div>
  )
}
