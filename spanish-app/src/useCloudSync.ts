import { useEffect, useRef, useState } from 'react'
import { type Session, fetchRemote, pushRemote, supabase } from './lib/cloud'
import { mergeStates } from './lib/merge'
import type { AppState } from './lib/storage'

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'error'

const PUSH_DELAY_MS = 2000

/**
 * Keeps progress backed up while signed in: on sign-in and whenever the app comes back to the
 * front it pulls the cloud copy and merges it in; local changes are pushed a moment later.
 */
export function useCloudSync(state: AppState, update: (fn: (s: AppState) => AppState) => void) {
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<SyncStatus>('off')
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const latest = useRef(state)
  const pulled = useRef(false)

  useEffect(() => {
    latest.current = state
  }, [state])

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) {
        pulled.current = false
        setStatus('off')
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id ?? null

  // Pull and merge on sign-in and when the app returns to the front.
  useEffect(() => {
    if (!userId) return
    let alive = true
    const pull = async () => {
      setStatus('syncing')
      try {
        const remote = await fetchRemote()
        if (!alive) return
        let merged = latest.current
        if (remote) {
          merged = mergeStates(latest.current, remote)
          update((s) => mergeStates(s, remote))
        }
        pulled.current = true
        await pushRemote(userId, merged)
        if (!alive) return
        setStatus('synced')
        setLastSynced(new Date())
      } catch {
        if (alive) setStatus('error')
      }
    }
    void pull()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void pull()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [userId, update])

  // Push local changes shortly after they happen.
  useEffect(() => {
    if (!userId || !pulled.current) return
    const timer = setTimeout(() => {
      setStatus('syncing')
      pushRemote(userId, latest.current).then(
        () => {
          setStatus('synced')
          setLastSynced(new Date())
        },
        () => setStatus('error'),
      )
    }, PUSH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [state, userId])

  return { email: session?.user.email ?? null, status, lastSynced }
}
