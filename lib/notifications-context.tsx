/**
 * NotificationsProvider — the in-app notification feed.
 *
 * Reads the current user's latest notifications and keeps them live via a
 * single Supabase realtime channel (centralized here because two independent
 * subscribers crash the channel). Exposes unreadCount + optimistic mutations.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { getSupabase } from '@/lib/supabase/client'
import { uniqueChannelName } from '@/lib/supabase/channel'
import { useUser } from '@/lib/user-context'
import type { NotificationRow } from '@/lib/types'
import { invalidateCache } from '@/lib/cache'

interface NotificationsContextValue {
  items: NotificationRow[]
  unreadCount: number
  loading: boolean
  /** true when the last load failed and nothing could be shown */
  error: boolean
  /** resolves to false when the request failed (callers may toast) */
  refresh: () => Promise<boolean>
  /** more (older) notifications exist on the server */
  hasMore: boolean
  loadingMore: boolean
  /** append the next page of older notifications */
  loadMore: () => Promise<void>
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  deleteNotification: (id: string) => Promise<void>
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null)

/** Notifications per request; older ones load on demand. */
export const NOTIFICATIONS_PAGE = 30

/**
 * Put a freshly fetched first page in front of what is already shown, keeping
 * older pages the user loaded (and anything newer the fetch didn't include).
 */
export function mergeFirstPage(prev: NotificationRow[], page: NotificationRow[], full: boolean): NotificationRow[] {
  if (!full) return page // the page holds everything there is
  const oldest = page[page.length - 1]?.created_at ?? ''
  const ids = new Set(page.map((n) => n.id))
  const older = prev.filter((n) => !ids.has(n.id) && String(n.created_at) < String(oldest))
  return [...page, ...older]
}

export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { session } = useUser()
  const userId: string | null = session?.user?.id ?? null

  const [items, setItems] = useState<NotificationRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const loadingMoreRef = useRef(false)
  const olderLoaded = useRef(false)
  const activeUser = useRef<string | null>(null)

  const refresh = useCallback(async (): Promise<boolean> => {
    if (!userId) {
      setItems([])
      setError(false)
      return true
    }
    setLoading(true)
    try {
      const supabase = getSupabase()
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(NOTIFICATIONS_PAGE)
      if (error) throw error
      if (activeUser.current === userId) {
        const page = (data ?? []) as NotificationRow[]
        const full = page.length === NOTIFICATIONS_PAGE
        setItems((prev) => mergeFirstPage(prev, page, full))
        // once older pages are shown, their own "more" state stays in charge
        if (!olderLoaded.current || !full) setHasMore(full)
        if (!full) olderLoaded.current = false
        setError(false)
      }
      return true
    } catch {
      // keep prior items
      if (activeUser.current === userId) setError(true)
      return false
    } finally {
      if (activeUser.current === userId) setLoading(false)
    }
  }, [userId])

  const loadMore = useCallback(async () => {
    if (!userId || loadingMoreRef.current) return
    const oldest = items[items.length - 1]?.created_at
    if (!oldest) return
    loadingMoreRef.current = true
    setLoadingMore(true)
    try {
      const { data, error } = await getSupabase()
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .lt('created_at', oldest)
        .order('created_at', { ascending: false })
        .limit(NOTIFICATIONS_PAGE)
      if (error) throw error
      if (activeUser.current !== userId) return
      const page = (data ?? []) as NotificationRow[]
      olderLoaded.current = true
      setItems((prev) => {
        const ids = new Set(prev.map((n) => n.id))
        return [...prev, ...page.filter((n) => !ids.has(n.id))]
      })
      setHasMore(page.length === NOTIFICATIONS_PAGE)
    } catch {
      /* keep what is shown; the button stays for another try */
    } finally {
      loadingMoreRef.current = false
      setLoadingMore(false)
    }
  }, [userId, items])

  useEffect(() => {
    activeUser.current = userId
    olderLoaded.current = false
    setHasMore(false)
    if (!userId) {
      setItems([])
      setError(false)
      setLoading(false)
      return
    }
    refresh()
    let subscribedOnce = false

    const supabase = getSupabase()
    const channel = supabase
      .channel(uniqueChannelName(`notifications:${userId}`))
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload: any) => {
          setItems((prev) => {
            if (payload.eventType === 'INSERT') {
              const row = payload.new as NotificationRow
              // the school changed something → don't serve cached lessons/classes
              if (row?.type === 'schedule' || row?.type === 'theory') invalidateCache('appts:', 'classes:', 'rsvp:')
              if (prev.some((n) => n.id === row.id)) return prev
              return [row, ...prev]
            }
            if (payload.eventType === 'UPDATE') {
              const row = payload.new as NotificationRow
              return prev.map((n) => (n.id === row.id ? row : n))
            }
            if (payload.eventType === 'DELETE') {
              const id = (payload.old as any)?.id
              return prev.filter((n) => n.id !== id)
            }
            return prev
          })
        },
      )
      .subscribe((status: string) => {
        // After a dropped connection the channel re-joins: refetch to fill the gap.
        if (status === 'SUBSCRIBED') {
          if (subscribedOnce) refresh()
          subscribedOnce = true
        }
      })

    return () => {
      try {
        supabase.removeChannel(channel)
      } catch {}
    }
  }, [userId, refresh])

  const markAsRead = useCallback(async (id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    )
    try {
      await getSupabase()
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
    } catch {}
  }, [])

  const markAllAsRead = useCallback(async () => {
    if (!userId) return
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    try {
      await getSupabase()
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false)
    } catch {}
  }, [userId])

  const deleteNotification = useCallback(async (id: string) => {
    let removed: NotificationRow | undefined
    setItems((prev) => {
      removed = prev.find((n) => n.id === id)
      return prev.filter((n) => n.id !== id)
    })
    try {
      const { error: delError } = await getSupabase().from('notifications').delete().eq('id', id)
      if (delError) throw delError
    } catch (e) {
      // rollback just this row (other realtime changes since then are kept)
      const row = removed
      if (row) {
        setItems((prev) =>
          prev.some((n) => n.id === id)
            ? prev
            : [...prev, row].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
        )
      }
      throw e
    }
  }, [])

  const unreadCount = useMemo(
    () => items.filter((n) => !n.is_read).length,
    [items],
  )

  const value = useMemo<NotificationsContextValue>(
    () => ({
      items,
      unreadCount,
      loading,
      error,
      refresh,
      hasMore,
      loadingMore,
      loadMore,
      markAsRead,
      markAllAsRead,
      deleteNotification,
    }),
    [items, unreadCount, loading, error, refresh, hasMore, loadingMore, loadMore, markAsRead, markAllAsRead, deleteNotification],
  )

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext)
  if (!ctx)
    throw new Error('useNotifications must be used within <NotificationsProvider>')
  return ctx
}
