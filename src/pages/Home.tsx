import { useAuth } from '../auth/AuthProvider'

// Placeholder until the client list lands in the next commit.
export default function Home() {
  const { session } = useAuth()
  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-600">Signed in as {session?.user.email}</p>
      <p className="text-gray-500">Client list coming next.</p>
    </div>
  )
}
