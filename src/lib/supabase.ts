import { createClient } from '@supabase/supabase-js'

// Public values only. The anon key is safe in the browser because
// Row Level Security in the database protects the data.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
