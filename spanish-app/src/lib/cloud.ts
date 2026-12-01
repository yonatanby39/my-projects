/**
 * Optional cloud backup of progress (Supabase). The app works fully without it.
 * One row per user in `public.progress`; row level security limits each user to their own row.
 */
import { type Session, createClient } from '@supabase/supabase-js'
import { type AppState, migrate } from './storage'

const SUPABASE_URL = 'https://nmrlvxlrzvymkpyqhjvf.supabase.co'
/** Publishable key: safe to ship in the browser, access is limited by row level security. */
const SUPABASE_KEY = 'sb_publishable_3p8ea53eBFNrk9PD6YOQUg_avOTPvLF'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

export type { Session }

/** Address the sign-in link returns to: this app, without any hash or query. */
function returnUrl(): string {
  return location.origin + location.pathname
}

export async function sendLoginEmail(email: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: returnUrl(), shouldCreateUser: true },
  })
  return error ? error.message : null
}

/** Sign in with the 6 digit code from the email (useful in the installed app on iPhone). */
export async function verifyLoginCode(email: string, code: string): Promise<string | null> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
  return error ? error.message : null
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}

export async function fetchRemote(): Promise<AppState | null> {
  const { data, error } = await supabase.from('progress').select('state').maybeSingle()
  if (error) throw error
  return data ? migrate(data.state) : null
}

export async function pushRemote(userId: string, state: AppState): Promise<void> {
  const { error } = await supabase
    .from('progress')
    .upsert({ user_id: userId, state, updated_at: new Date().toISOString() })
  if (error) throw error
}
