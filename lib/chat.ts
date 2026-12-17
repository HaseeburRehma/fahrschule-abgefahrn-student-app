import { getSupabase } from '@/lib/supabase/client'
import { chunks, fetchAllRows } from '@/lib/paging'
import type { Profile } from '@/lib/types'

export interface ChatMessage {
  id: string
  student_id: string
  sender_id: string
  from_admin: boolean
  body: string
  created_at: string
  read_at: string | null
}

/** Messages per request; older ones load on demand. */
export const THREAD_PAGE = 50

/**
 * The newest messages of a thread (or the ones before `before`), oldest first.
 * `hasMore` = older messages exist.
 */
export async function fetchThread(
  studentId: string,
  before?: string,
): Promise<{ rows: ChatMessage[]; hasMore: boolean }> {
  let q = getSupabase()
    .from('chat_messages')
    .select('*')
    .eq('student_id', studentId)
  if (before) q = q.lt('created_at', before)
  const { data, error } = await q.order('created_at', { ascending: false }).limit(THREAD_PAGE + 1)
  if (error) throw error
  const desc = (data ?? []) as ChatMessage[]
  return { rows: desc.slice(0, THREAD_PAGE).reverse(), hasMore: desc.length > THREAD_PAGE }
}

export async function sendMessage(params: {
  studentId: string
  senderId: string
  fromAdmin: boolean
  body: string
}): Promise<ChatMessage> {
  const { data, error } = await getSupabase()
    .from('chat_messages')
    .insert({
      student_id: params.studentId,
      sender_id: params.senderId,
      from_admin: params.fromAdmin,
      body: params.body,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as ChatMessage
}

/** Mark the other side's unread messages as read. */
export async function markThreadRead(
  studentId: string,
  readerIsAdmin: boolean,
): Promise<void> {
  await getSupabase()
    .from('chat_messages')
    .update({ read_at: new Date().toISOString() })
    .eq('student_id', studentId)
    .eq('from_admin', !readerIsAdmin) // read the opposite side
    .is('read_at', null)
}

export interface Conversation {
  student: Profile | null
  studentId: string
  lastBody: string
  lastAt: string
  unread: number // messages from the student not yet read by admin
}

/** Admin: one row per student who has any messages, newest first. */
export async function fetchConversations(): Promise<Conversation[]> {
  const supabase = getSupabase()
  const rows = await fetchAllRows<any>((from, to) => supabase.rpc('admin_chat_conversations').range(from, to))
  const byStudent = new Map<string, Conversation>()
  for (const r of rows) {
    byStudent.set(r.student_id, {
      student: null,
      studentId: r.student_id,
      lastBody: r.last_body,
      lastAt: r.last_at,
      unread: r.unread ?? 0,
    })
  }
  for (const part of chunks([...byStudent.keys()])) {
    const { data: profs } = await supabase.from('profiles').select('*').in('id', part)
    for (const p of (profs ?? []) as Profile[]) {
      const c = byStudent.get(p.id)
      if (c) c.student = p
    }
  }
  return [...byStudent.values()]
}

/**
 * Unread messages for the signed-in user: from the school (student) or from students
 * (admin). RLS limits a student to their own thread.
 */
export async function fetchUnreadCount(isAdmin: boolean): Promise<number> {
  const { count, error } = await getSupabase()
    .from('chat_messages')
    .select('id', { count: 'exact', head: true })
    .eq('from_admin', !isAdmin)
    .is('read_at', null)
  if (error) throw error
  return count ?? 0
}
