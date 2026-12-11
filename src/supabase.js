import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigured = Boolean(url && publishableKey)
export const catalogIntegrationEnabled = import.meta.env.VITE_ENABLE_CATALOG_INTEGRATION === 'true'

// This must use the same project URL and publishable/anon key as the Clothing admin app.
// Never put a service-role key or database password in a Vite environment variable.
export const supabase = supabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
