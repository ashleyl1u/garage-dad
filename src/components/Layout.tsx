import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useGoBack } from '../lib/nav'
import { errorText } from '../lib/format'
import { ui } from '../lib/ui'

export default function Layout() {
  const { pathname } = useLocation()
  // Installed on a phone's home screen there is no browser back button, so the header has one.
  const goBack = useGoBack('/')
  const isHome = pathname === '/'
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

  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-airy bg-mist px-4 py-2">
        {!isHome && (
          <button
            type="button"
            onClick={goBack}
            className="-ml-2 min-h-11 min-w-11 rounded-lg px-2 text-base font-medium text-navy"
          >
            ‹ Back
          </button>
        )}
        <Link to="/" className="flex min-h-11 min-w-0 flex-1 items-center truncate text-lg font-semibold text-navy">
          Garage Tracker
        </Link>
        <button
          onClick={signOut}
          className="min-h-11 shrink-0 rounded-lg border border-airy bg-white px-4 text-sm font-medium text-navy"
        >
          Sign out
        </button>
      </header>
      <main className="p-4">
        {signOutError && <p className={`${ui.errorBox} mb-4`}>Couldn't sign out: {signOutError}</p>}
        <Outlet />
      </main>
    </div>
  )
}
