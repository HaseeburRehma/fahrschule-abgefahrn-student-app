import { format } from 'date-fns/format'
import { de } from 'date-fns/locale/de'
import { enUS } from 'date-fns/locale/en-US'
import type { Locale } from '@/lib/types'

const LOCALES = { de, en: enUS }

/** Parsed date or null — callers render '' instead of "Invalid Date" / epoch for bad input. */
function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return isNaN(d.getTime()) ? null : d
}

/**
 * date-fns' German abbreviations end in a period ("Fr.", "Okt."); the Figma design
 * writes them without ("Fr, 2. Okt"). Removes periods that don't follow a digit.
 */
export function stripAbbrDots(s: string): string {
  return s.replace(/\./g, (m, i: number, str: string) => (/\d/.test(str[i - 1] ?? '') ? m : ''))
}

export function formatDateTime(iso: string | null | undefined, locale: Locale): string {
  const d = toDate(iso)
  if (!d) return ''
  try {
    return stripAbbrDots(
      format(d, 'EEE, d. MMM yyyy • HH:mm', {
        locale: LOCALES[locale],
      }),
    )
  } catch {
    return ''
  }
}

export function formatDate(iso: string | null | undefined, locale: Locale): string {
  const d = toDate(iso)
  if (!d) return ''
  try {
    return stripAbbrDots(format(d, 'd. MMM yyyy', { locale: LOCALES[locale] }))
  } catch {
    return ''
  }
}

export function formatTime(iso: string | null | undefined, locale: Locale): string {
  const d = toDate(iso)
  if (!d) return ''
  try {
    return format(d, 'HH:mm', { locale: LOCALES[locale] })
  } catch {
    return ''
  }
}

/**
 * Parse an admin-entered "YYYY-MM-DD HH:MM" (or ISO) local datetime into an
 * ISO string. Returns null when unparseable.
 */
export function parseLocalDateTime(input: string): string | null {
  const s = input.trim().replace(' ', 'T')
  let parts: string[] | null = null
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (iso) parts = iso.slice(1, 6)
  else {
    // German office format: "21.12.2026 17:00"
    const de = input.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4}),?\s+(\d{1,2}):(\d{2})$/)
    if (de) parts = [de[3], de[2], de[1], de[4], de[5]]
  }
  if (!parts) return null
  const [y, mo, d, h, mi] = parts.map(Number)
  const dt = new Date(y, mo - 1, d, h, mi)
  if (isNaN(dt.getTime())) return null
  // reject overflow like 31.02. or 25:00 instead of silently rolling over
  if (dt.getMonth() !== mo - 1 || dt.getDate() !== d || dt.getHours() !== h || dt.getMinutes() !== mi) return null
  return dt.toISOString()
}

export function formatPrice(eur: number, locale: Locale): string {
  try {
    return new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
      style: 'currency',
      currency: 'EUR',
    }).format(eur)
  } catch {
    return `€${eur}`
  }
}
