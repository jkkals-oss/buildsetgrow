import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_BSGOS_SUPABASE_URL
const key = import.meta.env.VITE_BSGOS_SUPABASE_PUBLISHABLE_KEY
// No fallback to an unrelated database, and no development bypass.
export const auth = typeof url === 'string' && url.startsWith('https://') && typeof key === 'string' && key.trim()
  ? createClient(url, key, { auth: { storageKey: 'bsgos-auth-v1', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } })
  : null
