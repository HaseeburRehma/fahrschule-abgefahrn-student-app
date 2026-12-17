import { getSupabase } from '@/lib/supabase/client'
import { fetchAllRows } from '@/lib/paging'
import { cached, invalidateCache } from '@/lib/cache'

/** Map of classId → attending(true/false) for the current student. */
export function fetchMyRsvp(userId: string): Promise<Map<string, boolean>> {
  return cached(`rsvp:${userId}`, 60000, () => _fetchMyRsvp(userId)).then((m) => new Map(m))
}

async function _fetchMyRsvp(userId: string): Promise<Map<string, boolean>> {
  const { data, error } = await getSupabase()
    .from('class_rsvp')
    .select('class_id, attending')
    .eq('student_id', userId)
  if (error) throw error
  const m = new Map<string, boolean>()
  for (const r of (data ?? []) as any[]) m.set(r.class_id, r.attending)
  return m
}

export async function setRsvp(
  userId: string,
  classId: string,
  attending: boolean,
): Promise<void> {
  // a saved spot also shows the lesson under Termine (see fetchMyClasses)
  invalidateCache('rsvp:', 'classes:')
  const { error } = await getSupabase()
    .from('class_rsvp')
    .upsert(
      {
        student_id: userId,
        class_id: classId,
        attending,
        responded_at: new Date().toISOString(),
      },
      { onConflict: 'student_id,class_id' },
    )
  if (error) throw error
}

/** Attendance for a class (admin view): counts plus who saved a spot. */
export async function fetchClassAttendance(
  classId: string,
): Promise<{ yes: number; no: number; attendingIds: string[] }> {
  const { data, error } = await getSupabase()
    .from('class_rsvp')
    .select('student_id, attending')
    .eq('class_id', classId)
  if (error) throw error
  let no = 0
  const attendingIds: string[] = []
  for (const r of (data ?? []) as any[]) r.attending ? attendingIds.push(r.student_id) : no++
  return { yes: attendingIds.length, no, attendingIds }
}

/** Saved spots per class (admin list): classId → number of students coming. */
export async function fetchSpotCounts(): Promise<Map<string, number>> {
  const supabase = getSupabase()
  const rows = await fetchAllRows<{ class_id: string }>((from, to) =>
    supabase
      .from('class_rsvp')
      .select('class_id')
      .eq('attending', true)
      .order('class_id')
      .order('student_id')
      .range(from, to),
  )
  const m = new Map<string, number>()
  for (const r of rows) m.set(r.class_id, (m.get(r.class_id) ?? 0) + 1)
  return m
}
