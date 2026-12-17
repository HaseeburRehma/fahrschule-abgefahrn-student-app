import { beforeEach, describe, expect, it, vi } from 'vitest'

// Minimal Supabase query-builder mock: every chain resolves to the rows set per table.
const rows: Record<string, any[]> = {}
const calls: { table: string; op: string; args: any[] }[] = []

function builder(table: string) {
  const result = () => Promise.resolve({ data: rows[table] ?? [], error: null })
  const b: any = {
    then: (ok: any, bad: any) => result().then(ok, bad),
  }
  for (const op of ['select', 'eq', 'order', 'range', 'upsert']) {
    b[op] = (...args: any[]) => {
      calls.push({ table, op, args })
      return b
    }
  }
  return b
}

vi.mock('@/lib/supabase/client', () => ({ getSupabase: () => ({ from: (t: string) => builder(t) }) }))

import { fetchClassAttendance, fetchSpotCounts, setRsvp } from '../lib/rsvp'
import { fetchMyClasses } from '../lib/data'
import { cached } from '../lib/cache'

beforeEach(() => {
  for (const k of Object.keys(rows)) delete rows[k]
  calls.length = 0
})

describe('Platz sichern (class_rsvp)', () => {
  it('counts saved spots per lesson, only attending=true', async () => {
    rows.class_rsvp = [{ class_id: 'a' }, { class_id: 'a' }, { class_id: 'b' }]
    const m = await fetchSpotCounts()
    expect(Object.fromEntries(m)).toEqual({ a: 2, b: 1 })
    expect(calls).toContainEqual({ table: 'class_rsvp', op: 'eq', args: ['attending', true] })
  })

  it('lists who is coming for one lesson and counts cancellations separately', async () => {
    rows.class_rsvp = [
      { student_id: 's1', attending: true },
      { student_id: 's2', attending: false },
      { student_id: 's3', attending: true },
    ]
    expect(await fetchClassAttendance('c1')).toEqual({ yes: 2, no: 1, attendingIds: ['s1', 's3'] })
  })

  it('shows saved lessons under Termine next to enrolled ones, without duplicates', async () => {
    const c1 = { id: 'c1', title_de: 'Thema 03', starts_at: '2026-12-21T16:00:00Z' }
    const c2 = { id: 'c2', title_de: 'Thema 06', starts_at: '2026-12-22T16:00:00Z' }
    rows.class_enrollments = [{ theory_classes: c1 }]
    rows.class_rsvp = [{ theory_classes: c1 }, { theory_classes: c2 }, { theory_classes: null }]
    const list = await fetchMyClasses('student-1')
    expect(list.map((c) => c.id)).toEqual(['c1', 'c2'])
  })

  it('saving or cancelling refreshes the Termine list cache', async () => {
    let loads = 0
    const load = () => cached('classes:student-2', 60_000, async () => ++loads)
    await load()
    await load()
    expect(loads).toBe(1)
    await setRsvp('student-2', 'c1', true)
    await load()
    expect(loads).toBe(2)
    expect(calls).toContainEqual(
      expect.objectContaining({ table: 'class_rsvp', op: 'upsert' }),
    )
  })
})
