import { useState } from 'react'
import { Outlet, matchPath, useLocation } from 'react-router-dom'
import { useGoBack } from '../lib/nav'
import { ui } from '../lib/ui'
import { ChevronLeft } from './Icons'
import { HeaderSlotContext } from './HeaderActions'

// The name shown in the header for each route. Checked in order, so /clients/new comes before /clients/:id.
const TITLES: [string, string][] = [
  ['/clients/new', 'New client'],
  ['/clients/:id/edit', 'Edit client'],
  ['/clients/:clientId/cars/new', 'New car'],
  ['/clients/:id', 'Client'],
  ['/cars/:id/edit', 'Edit car'],
  ['/cars/:carId/tickets/new', 'New job'],
  ['/cars/:id', 'Car'],
  ['/tickets/new', 'New job'],
  ['/tickets/:id/edit', 'Edit job'],
  ['/tickets/:id', 'Job'],
  ['/settings', 'Settings'],
]

export default function Layout() {
  const { pathname } = useLocation()
  // Installed on a phone's home screen there is no browser back button, so the header has one.
  const goBack = useGoBack('/')
  const isHome = pathname === '/'
  const title = TITLES.find(([pattern]) => matchPath(pattern, pathname))?.[1] ?? 'Not found'
  // The right of the header, where a page can put its ⋮ menu (see HeaderActions).
  const [slot, setSlot] = useState<HTMLElement | null>(null)

  return (
    <div className="mx-auto min-h-screen max-w-2xl">
      {/* Home has its own top area (app name and Sign out). */}
      {!isHome && (
        <header className="sticky top-0 z-10 grid grid-cols-[3rem_1fr_3rem] items-center bg-white px-5 py-2">
          <button type="button" onClick={goBack} aria-label="Back" className={ui.btnIcon}>
            <ChevronLeft />
          </button>
          <p className="truncate text-center text-[17px] font-semibold text-gray-900">{title}</p>
          <div ref={setSlot} className="flex justify-end" />
        </header>
      )}
      <main className="px-5 pt-3 pb-8">
        <HeaderSlotContext.Provider value={slot}>
          <Outlet />
        </HeaderSlotContext.Provider>
      </main>
    </div>
  )
}
