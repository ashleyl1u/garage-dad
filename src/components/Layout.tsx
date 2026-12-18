import { Link, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useGoBack } from '../lib/nav'

export default function Layout() {
  const { pathname } = useLocation()
  // Installed on a phone's home screen there is no browser back button, so the header has one.
  const goBack = useGoBack('/')
  const isHome = pathname === '/'

  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-4 py-2">
        {!isHome && (
          <button
            type="button"
            onClick={goBack}
            className="-ml-2 min-h-11 min-w-11 rounded-lg px-2 text-base font-medium"
          >
            ‹ Back
          </button>
        )}
        <Link to="/" className="flex min-h-11 min-w-0 flex-1 items-center truncate text-lg font-semibold">
          Garage Tracker
        </Link>
        <button
          onClick={() => supabase.auth.signOut()}
          className="min-h-11 shrink-0 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium"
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
