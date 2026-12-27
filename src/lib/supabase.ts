import { createClient } from '@supabase/supabase-js'

// Publishable key: safe to ship in the browser. Data access is enforced by RLS in the database.
const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_KEY as string

export const supabase = createClient(url, key)

export const STORAGE_BUCKET = 'products'
