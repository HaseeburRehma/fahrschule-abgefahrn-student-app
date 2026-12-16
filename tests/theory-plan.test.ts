import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase/client', () => ({ getSupabase: () => ({}) }))

import { classEnd, classTitlesForTopic, defaultEndIso, planWebsiteUrl, upcomingByDay } from '../lib/theory-plan'
import { parseLocalDateTime } from '../lib/format'
import { topicPdfUrl } from '../lib/theory-content'
import type { TheoryClass } from '../lib/types'

const cls = (id: string, start: Date, endMin?: number): TheoryClass => ({
  id,
  topic_id: null,
  title_de: id,
  title_en: id,
  starts_at: start.toISOString(),
  ends_at: endMin ? new Date(start.getTime() + endMin * 60_000).toISOString() : null,
  location: null,
  notes: null,
  created_at: start.toISOString(),
})

describe('Theorieplan', () => {
  const now = new Date(2026, 11, 21, 18, 0) // Mon 21.12.2026 18:00

  it('lists lessons that have not ended, sorted and grouped per day', () => {
    const days = upcomingByDay(
      [
        cls('tue', new Date(2026, 11, 22, 11, 0)),
        cls('mon-late', new Date(2026, 11, 21, 18, 30)),
        cls('mon-running', new Date(2026, 11, 21, 17, 0)), // 17:00–18:30, still running at 18:00
        cls('mon-over', new Date(2026, 11, 21, 15, 0), 60), // ended 16:00
        cls('tue-early', new Date(2026, 11, 22, 9, 0)),
      ],
      now,
    )
    expect(days.map((d) => d.items.map((c) => c.id))).toEqual([['mon-running', 'mon-late'], ['tue-early', 'tue']])
    expect(days[1].day).toEqual(new Date(2026, 11, 22))
  })

  it('ends a lesson after 90 minutes unless the office set an end', () => {
    const start = new Date(2026, 11, 21, 17, 0)
    expect(classEnd(cls('a', start))).toEqual(new Date(2026, 11, 21, 18, 30))
    expect(classEnd(cls('b', start, 45))).toEqual(new Date(2026, 11, 21, 17, 45))
  })

  it('keeps the old duration when a lesson is moved', () => {
    const start = new Date(2026, 11, 21, 17, 0).toISOString()
    expect(defaultEndIso(start)).toBe(new Date(2026, 11, 21, 18, 30).toISOString())
    const before = cls('x', new Date(2026, 11, 1, 10, 0), 60)
    expect(defaultEndIso(start, before)).toBe(new Date(2026, 11, 21, 18, 0).toISOString())
  })

  it('fills in titles from the picked topic', () => {
    expect(classTitlesForTopic({ number: 6, title_de: 'x', title_en: 'y' })).toEqual({
      de: 'Thema 06 · Verkehrszeichen & Einrichtungen',
      en: 'Topic 6 · Traffic signs & devices',
    })
  })

  it('links the monthly plan on the website per language', () => {
    expect(planWebsiteUrl('de')).toBe('https://fahrschule-abgefahrn.de/theorie-plan')
    expect(planWebsiteUrl('en')).toBe('https://fahrschule-abgefahrn.de/en/theory-plan')
  })
})

describe('office date input', () => {
  it('accepts German and ISO dates', () => {
    const want = new Date(2026, 11, 21, 17, 0).toISOString()
    expect(parseLocalDateTime('21.12.2026 17:00')).toBe(want)
    expect(parseLocalDateTime('21.12.2026, 17:00')).toBe(want)
    expect(parseLocalDateTime('2026-12-21 17:00')).toBe(want)
    expect(parseLocalDateTime('1.2.2027 9:05')).toBe(new Date(2027, 1, 1, 9, 5).toISOString())
  })

  it('rejects impossible dates instead of rolling over', () => {
    expect(parseLocalDateTime('31.02.2027 17:00')).toBeNull()
    expect(parseLocalDateTime('21.12.2026 25:00')).toBeNull()
    expect(parseLocalDateTime('21.12.26 17:00')).toBeNull()
    expect(parseLocalDateTime('morgen')).toBeNull()
  })
})

describe('topic PDFs', () => {
  it('has the school PDF for every one of the 14 topics', () => {
    for (let n = 1; n <= 14; n++) {
      expect(topicPdfUrl(n)).toMatch(new RegExp(`^https://fahrschule-abgefahrn\\.de/wp-content/uploads/2026/04/Abgefahrn_Thema${String(n).padStart(2, '0')}_.+\\.pdf$`))
    }
    expect(topicPdfUrl(15)).toBeNull()
  })
})
