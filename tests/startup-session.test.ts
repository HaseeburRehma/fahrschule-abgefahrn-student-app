import { describe, expect, it } from 'vitest'
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js'

import { parseStoredSession, startupSession } from '../lib/auth/startup-session'

const saved = { access_token: 'a', refresh_token: 'r', expires_at: 1, user: { id: 'u1' } }
const readSaved = async () => saved
const readNothing = async () => null

describe('startup session (stay signed in)', () => {
  it('uses the session supabase-js returns', async () => {
    const live = { ...saved, access_token: 'fresh' }
    expect(await startupSession(async () => ({ data: { session: live }, error: null }), readSaved)).toBe(live)
  })

  it('keeps the saved login when the refresh could not reach the server (offline)', async () => {
    const offline = new AuthRetryableFetchError('Failed to fetch', 0)
    expect(await startupSession(async () => ({ data: { session: null }, error: offline }), readSaved)).toBe(saved)
  })

  it('keeps the saved login when startup times out', async () => {
    expect(await startupSession(() => Promise.reject(new Error('timeout')), readSaved)).toBe(saved)
  })

  it('signs out when the server rejects the login (revoked / signed out elsewhere)', async () => {
    const revoked = new AuthApiError('Invalid Refresh Token: Refresh Token Not Found', 400, 'refresh_token_not_found')
    expect(await startupSession(async () => ({ data: { session: null }, error: revoked }), readSaved)).toBeNull()
  })

  it('stays signed out when nobody is logged in', async () => {
    expect(await startupSession(async () => ({ data: { session: null }, error: null }), readSaved)).toBeNull()
    expect(await startupSession(() => Promise.reject(new Error('timeout')), readNothing)).toBeNull()
  })

  it('never throws when reading storage fails', async () => {
    const broken = () => Promise.reject(new Error('storage'))
    expect(await startupSession(() => Promise.reject(new Error('timeout')), broken)).toBeNull()
  })
})

describe('saved session parsing', () => {
  it('accepts a refreshable session with a user', () => {
    expect(parseStoredSession(JSON.stringify(saved))).toEqual(saved)
  })

  it('rejects empty, broken or incomplete data', () => {
    expect(parseStoredSession(null)).toBeNull()
    expect(parseStoredSession('{not json')).toBeNull()
    expect(parseStoredSession(JSON.stringify({ ...saved, refresh_token: '' }))).toBeNull()
    expect(parseStoredSession(JSON.stringify({ ...saved, user: null }))).toBeNull()
  })
})
