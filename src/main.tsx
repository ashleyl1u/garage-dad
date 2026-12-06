import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const root = createRoot(document.getElementById('root')!)

async function start() {
  // Show a friendly message if the .env file is missing or empty.
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
    root.render(
      <main className="mx-auto max-w-md p-6">
        <h1 className="mb-2 text-xl font-semibold">Setup needed</h1>
        <p>
          Copy <code>.env.example</code> to <code>.env</code>, fill in your Supabase URL and public
          key, then restart <code>npm run dev</code>.
        </p>
      </main>,
    )
    return
  }
  const [{ AuthProvider }, { default: App }] = await Promise.all([
    import('./auth/AuthProvider'),
    import('./App'),
  ])
  root.render(
    <StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StrictMode>,
  )
}

start()
