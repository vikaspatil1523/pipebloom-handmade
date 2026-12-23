import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY, connected } from '../data/catalog.js'

// Read before the client starts, because it removes the tokens from the address.
export const isRecovery = /type=recovery/.test(window.location.hash)
export const linkError = new URLSearchParams(window.location.hash.slice(1)).get('error_description')

export const db = connected ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
