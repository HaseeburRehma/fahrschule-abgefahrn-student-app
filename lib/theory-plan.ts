/**
 * Theorieplan: every upcoming theory lesson of the school, grouped by day. The office
 * keeps it up to date under Admin → Unterricht → Theorieunterricht.
 */

import type { Locale, TheoryClass, TheoryTopic } from '@/lib/types'
import { topicTitle } from '@/lib/theory-content'

/** Theory lessons are 90 minutes when the office didn't enter an end time. */
export const DEFAULT_CLASS_MIN = 90

/** The school's monthly plan as a picture, on its website. */
export function planWebsiteUrl(locale: Locale): string {
  return locale === 'en' ? 'https://fahrschule-abgefahrn.de/en/theory-plan' : 'https://fahrschule-abgefahrn.de/theorie-plan'
}

export function classEnd(c: Pick<TheoryClass, 'starts_at' | 'ends_at'>): Date {
  const end = c.ends_at ? new Date(c.ends_at) : null
  if (end && !isNaN(end.getTime())) return end
  return new Date(new Date(c.starts_at).getTime() + DEFAULT_CLASS_MIN * 60_000)
}

export type PlanDay<C extends TheoryClass = TheoryClass> = { key: string; day: Date; items: C[] }

/** Lessons that haven't ended yet, sorted and grouped by local calendar day. */
export function upcomingByDay<C extends TheoryClass>(classes: C[], now = new Date()): PlanDay<C>[] {
  const upcoming = classes
    .filter((c) => !isNaN(new Date(c.starts_at).getTime()) && classEnd(c).getTime() > now.getTime())
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
  const days: PlanDay<C>[] = []
  for (const c of upcoming) {
    const start = new Date(c.starts_at)
    const key = `${start.getFullYear()}-${start.getMonth() + 1}-${start.getDate()}`
    const last = days[days.length - 1]
    if (last && last.key === key) last.items.push(c)
    else days.push({ key, day: new Date(start.getFullYear(), start.getMonth(), start.getDate()), items: [c] })
  }
  return days
}

/** End time the office didn't have to type: the old duration on edits, else 90 minutes. */
export function defaultEndIso(startIso: string, previous?: Pick<TheoryClass, 'starts_at' | 'ends_at'> | null): string {
  const prevMs = previous?.ends_at ? new Date(previous.ends_at).getTime() - new Date(previous.starts_at).getTime() : NaN
  const ms = Number.isFinite(prevMs) && prevMs > 0 ? prevMs : DEFAULT_CLASS_MIN * 60_000
  return new Date(new Date(startIso).getTime() + ms).toISOString()
}

/** Titles filled in when the office picks a topic, e.g. "Thema 06 · Verkehrszeichen". */
export function classTitlesForTopic(topic: Pick<TheoryTopic, 'number' | 'title_de' | 'title_en'>): { de: string; en: string } {
  return {
    de: `Thema ${String(topic.number).padStart(2, '0')} · ${topicTitle(topic, 'de')}`,
    en: `Topic ${topic.number} · ${topicTitle(topic, 'en')}`,
  }
}
