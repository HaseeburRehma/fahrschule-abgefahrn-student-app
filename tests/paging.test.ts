import { describe, expect, it, vi } from 'vitest'

// fetchThread talks to Supabase: a fake that serves a 120-message thread.
const thread = Array.from({ length: 120 }, (_, i) => ({
  id: `m${i}`,
  student_id: 's1',
  created_at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
}))
vi.mock('@/lib/supabase/client', () => ({
  getSupabase: () => ({
    from: () => {
      const q: any = {
        before: null as string | null,
        n: 0,
        select: () => q,
        eq: () => q,
        lt: (_c: string, v: string) => ((q.before = v), q),
        order: () => q,
        limit: (n: number) => ((q.n = n), q),
        then: (res: (v: any) => void) => {
          const rows = thread
            .filter((m) => !q.before || m.created_at < q.before)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .slice(0, q.n)
          res({ data: rows, error: null })
        },
      }
      return q
    },
  }),
}))
vi.mock('@/lib/user-context', () => ({ useUser: () => ({}) }))

import { chunks, fetchAllRows } from '../lib/paging'
import { upcomingPage } from '../lib/admin-list'
import { mergeFirstPage, NOTIFICATIONS_PAGE } from '../lib/notifications-context'
import { fetchThread, THREAD_PAGE } from '../lib/chat'

describe('fetchAllRows', () => {
  it('reads past the 1000-row cap in ranges and stops at a short chunk', async () => {
    const total = 2345
    const ranges: [number, number][] = []
    const rows = await fetchAllRows<number>(async (from, to) => {
      ranges.push([from, to])
      const data = Array.from({ length: Math.max(0, Math.min(to, total - 1) - from + 1) }, (_, i) => from + i)
      return { data, error: null }
    })
    expect(rows).toHaveLength(total)
    expect(rows[2344]).toBe(2344)
    expect(ranges).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ])
  })

  it('an exact multiple costs one extra empty request, no more', async () => {
    let calls = 0
    const rows = await fetchAllRows<number>(async (from) => {
      calls++
      return { data: from < 2000 ? Array(1000).fill(1) : [], error: null }
    })
    expect(rows).toHaveLength(2000)
    expect(calls).toBe(3)
  })

  it('throws on an error instead of returning a partial list', async () => {
    await expect(
      fetchAllRows(async (from) => (from ? { data: null, error: new Error('boom') } : { data: Array(1000).fill(1), error: null })),
    ).rejects.toThrow('boom')
  })
})

describe('chunks', () => {
  it('splits ids for .in() filters', () => {
    expect(chunks([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunks([], 2)).toEqual([])
  })
})

describe('upcomingPage', () => {
  const at = (h: number) => ({ starts_at: new Date(Date.UTC(2026, 0, 1, h)).toISOString() })
  const list = Array.from({ length: 60 }, (_, i) => at(i))
  const now = Date.UTC(2026, 0, 1, 30, 30) // between item 30 and 31

  it('opens on the page holding the next upcoming item', () => {
    expect(upcomingPage(list, (x) => x.starts_at, 25, now)).toBe(2) // item 31 → page 2
    expect(upcomingPage(list, (x) => x.starts_at, 10, now)).toBe(4)
  })
  it('everything in the past → last page; empty → page 1', () => {
    expect(upcomingPage(list, (x) => x.starts_at, 25, Date.UTC(2030, 0, 1))).toBe(3)
    expect(upcomingPage([], (x: any) => x.starts_at, 25, now)).toBe(1)
  })
})

describe('mergeFirstPage (notifications)', () => {
  const n = (id: string, min: number) => ({ id, created_at: new Date(Date.UTC(2026, 0, 1, 0, min)).toISOString() }) as any

  it('keeps older pages the user loaded when the first page refreshes', () => {
    const prev = [n('a', 50), n('b', 40), n('old1', 10), n('old2', 5)]
    const page = [n('new', 60), n('a', 50), n('b', 40)]
    expect(mergeFirstPage(prev, page, true).map((x) => x.id)).toEqual(['new', 'a', 'b', 'old1', 'old2'])
  })
  it('a short first page is the whole list (deleted rows disappear)', () => {
    expect(mergeFirstPage([n('gone', 1)], [n('a', 5)], false).map((x) => x.id)).toEqual(['a'])
  })
  it('page size stays small', () => {
    expect(NOTIFICATIONS_PAGE).toBeLessThanOrEqual(50)
  })
})

describe('fetchThread', () => {
  it('returns the newest page oldest-first and says older ones exist', async () => {
    const { rows, hasMore } = await fetchThread('s1')
    expect(rows).toHaveLength(THREAD_PAGE)
    expect(rows[0].id).toBe(`m${120 - THREAD_PAGE}`)
    expect(rows[rows.length - 1].id).toBe('m119')
    expect(hasMore).toBe(true)
  })

  it('pages back to the very first message without gaps or repeats', async () => {
    const seen: string[] = []
    let before: string | undefined
    for (let guard = 0; guard < 10; guard++) {
      const { rows, hasMore } = await fetchThread('s1', before)
      seen.unshift(...rows.map((m) => m.id))
      if (!hasMore) break
      before = rows[0].created_at
    }
    expect(seen).toEqual(thread.map((m) => m.id))
  })
})
