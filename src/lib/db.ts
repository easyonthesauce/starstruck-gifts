import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let _db: SupabaseClient | null = null
let _dbAdmin: SupabaseClient | null = null

function getDb() {
  if (!_db) _db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  return _db
}

function getDbAdmin() {
  if (!_dbAdmin) _dbAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  return _dbAdmin
}

// Public client — respects Row Level Security
export const db = new Proxy({} as SupabaseClient, { get: (_, prop) => getDb()[prop as keyof SupabaseClient] })

// Service client — bypasses RLS, server-side only (agents, webhooks)
export const dbAdmin = new Proxy({} as SupabaseClient, { get: (_, prop) => getDbAdmin()[prop as keyof SupabaseClient] })
