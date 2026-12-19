import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthProvider'
import Layout from './components/Layout'
import Login from './pages/Login'
import Home from './pages/Home'
import ClientForm from './pages/ClientForm'
import ClientDetail from './pages/ClientDetail'
import CarForm from './pages/CarForm'
import CarDetail from './pages/CarDetail'
import TicketForm from './pages/TicketForm'
import TicketDetail from './pages/TicketDetail'
import NewTicket from './pages/NewTicket'
import Settings from './pages/Settings'

function NotFound() {
  return (
    <div className="space-y-4">
      <p className="text-lg font-semibold">Page not found</p>
      <Link to="/" className="inline-flex min-h-11 items-center underline">
        Go to home
      </Link>
    </div>
  )
}

export default function App() {
  const { session, loading } = useAuth()
  if (loading) return <p className="p-6 text-neutral-600">Loading…</p>
  // Signed out: show Login at any URL. After sign-in the URL is unchanged, so deep links still work.
  if (!session) return <Login />
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="clients/new" element={<ClientForm key="new" />} />
          <Route path="clients/:id" element={<ClientDetail />} />
          <Route path="clients/:id/edit" element={<ClientForm key="edit" />} />
          <Route path="clients/:clientId/cars/new" element={<CarForm key="new" />} />
          <Route path="cars/:id" element={<CarDetail />} />
          <Route path="cars/:id/edit" element={<CarForm key="edit" />} />
          <Route path="cars/:carId/tickets/new" element={<TicketForm key="new" />} />
          <Route path="tickets/new" element={<NewTicket />} />
          <Route path="tickets/:id" element={<TicketDetail />} />
          <Route path="tickets/:id/edit" element={<TicketForm key="edit" />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
