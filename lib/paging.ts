/**
 * Supabase returns at most 1000 rows per request and cuts the rest silently.
 * fetchAllRows reads a list in 1000-row ranges until it is complete; the
 * screens then page through it (components/admin/pager.tsx).
 */

export const DB_CHUNK = 1000

type RangeQuery = PromiseLike<{ data: unknown[] | null; error: unknown }>

/** `build(from, to)` must return the same ordered query with `.range(from, to)`. */
export async function fetchAllRows<T>(build: (from: number, to: number) => RangeQuery, chunk = DB_CHUNK): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += chunk) {
    const { data, error } = await build(from, from + chunk - 1)
    if (error) throw error
    const rows = (data ?? []) as T[]
    out.push(...rows)
    if (rows.length < chunk) return out
  }
}

/** Split ids for `.in()` filters so the request URL stays short. */
export function chunks<T>(list: T[], size = 200): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}
