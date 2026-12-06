import { useAuth } from './auth/AuthProvider'
import Login from './pages/Login'
import Home from './pages/Home'

export default function App() {
  const { session, loading } = useAuth()
  if (loading) return <p className="p-6 text-gray-500">Loading…</p>
  return session ? <Home /> : <Login />
}
