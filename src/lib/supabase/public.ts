import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Cookieless Supabase client for public, non-user-specific reads
 * (opportunities, funders, focus areas).
 *
 * Unlike the server client, this does not read request cookies, so pages
 * that use it can be statically cached (ISR) instead of re-rendered on
 * every request. Never use it for anything that depends on the signed-in user.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )
}
