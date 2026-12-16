/**
 * Which session the app starts with.
 *
 * supabase-js refreshes an expired access token on startup. When that refresh cannot
 * reach the server (offline, bad signal, timeout) it reports "no session" although the
 * login is still saved on the phone – the student would land on the login screen.
 * In that case we keep the saved login; supabase-js refreshes it as soon as the
 * network is back. A refresh the server rejects (revoked / signed out elsewhere) is not
 * a network error, and supabase-js deletes the saved login first – that still signs out.
 */

import { isAuthRetryableFetchError } from '@supabase/supabase-js'

type LoadResult = { data?: { session?: any } | null; error?: unknown }

/** A saved session is usable when it can still be refreshed and names its user. */
export function parseStoredSession(raw: string | null | undefined): any | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw)
    return s && typeof s.refresh_token === 'string' && s.refresh_token && s.user?.id ? s : null
  } catch {
    return null
  }
}

export async function startupSession(
  load: () => Promise<LoadResult>,
  readStored: () => Promise<any | null>,
): Promise<any | null> {
  try {
    const { data, error } = await load()
    const session = data?.session ?? null
    if (session || !isAuthRetryableFetchError(error)) return session
  } catch {
    // timed out or storage hiccup → fall back to the saved login below
  }
  return readStored().catch(() => null)
}
