/**
 * Live unread-message count for the Chat button in the bottom bar. Refetches on every
 * chat change (new message, message read) and when the app comes back to the front.
 */

import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { getSupabase } from '@/lib/supabase/client'
import { uniqueChannelName } from '@/lib/supabase/channel'
import { fetchUnreadCount } from '@/lib/chat'
import { useUser } from '@/lib/user-context'

export function useChatUnread(): number {
  const { session, isAdmin } = useUser()
  const uid: string | null = session?.user?.id ?? null
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!uid) {
      setCount(0)
      return
    }
    let alive = true
    const refresh = () => {
      fetchUnreadCount(isAdmin)
        .then((n) => {
          if (alive) setCount(n)
        })
        .catch(() => {})
    }
    refresh()
    const supabase = getSupabase()
    const channel = supabase
      .channel(uniqueChannelName(`chat-unread:${uid}`))
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_messages', ...(isAdmin ? {} : { filter: `student_id=eq.${uid}` }) },
        refresh,
      )
      .subscribe()
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh()
    })
    return () => {
      alive = false
      app.remove()
      supabase.removeChannel(channel)
    }
  }, [uid, isAdmin])

  return count
}
