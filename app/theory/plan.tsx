/**
 * Theorieplan: every upcoming theory lesson of the school, grouped by day. The office
 * keeps it current under Admin → Unterricht → Theorieunterricht; a link opens the
 * monthly plan picture on the school's website. "Platz sichern" records an RSVP
 * (class_rsvp) so the office sees who is coming; saved lessons also show under Termine.
 */

import React, { useCallback, useRef, useState } from 'react'
import { RefreshControl, View } from 'react-native'
import { router, useFocusEffect } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { ArrowSquareOut } from 'phosphor-react-native/src/icons/ArrowSquareOut'
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots'
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight'
import { CheckCircle } from 'phosphor-react-native/src/icons/CheckCircle'
import { HandWaving } from 'phosphor-react-native/src/icons/HandWaving'
import { MapPin } from 'phosphor-react-native/src/icons/MapPin'

import { Button, C, Card, EmptyState, ErrorState, Screen, Skeleton, T, TopBar, useToast } from '@/components/ds'
import { Pressable } from '@/components/ds/pressable'
import { useTranslation } from '@/lib/i18n'
import { fetchTheoryPlan } from '@/lib/data'
import { fetchMyRsvp, setRsvp } from '@/lib/rsvp'
import { useUser } from '@/lib/user-context'
import { invalidateCache } from '@/lib/cache'
import { classEnd, planWebsiteUrl, upcomingByDay } from '@/lib/theory-plan'
import type { TheoryClass } from '@/lib/types'
import { hhmm, shortDate } from '@/components/theory/dates'
import { useRequestGuard } from '@/lib/use-request-guard'

export default function TheoryPlanScreen() {
  const { t, locale } = useTranslation()
  const toast = useToast()
  const guard = useRequestGuard()
  const [classes, setClasses] = useState<TheoryClass[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(false)
  const loadedOnce = useRef(false)
  const { session, isAdmin } = useUser()
  const uid: string | null = session?.user?.id ?? null
  const [rsvp, setRsvpMap] = useState<Map<string, boolean>>(new Map())
  /** class ids with a save/cancel in flight (double taps) */
  const spotBusy = useRef<Set<string>>(new Set())
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set())

  const load = useCallback(async (): Promise<boolean> => {
    const req = guard.begin()
    try {
      const [rows, mine] = await Promise.all([
        fetchTheoryPlan(),
        uid ? fetchMyRsvp(uid).catch(() => new Map<string, boolean>()) : Promise.resolve(new Map<string, boolean>()),
      ])
      if (!guard.isCurrent(req)) return true
      setClasses(rows)
      setRsvpMap(mine)
      setError(false)
      loadedOnce.current = true
      return true
    } catch {
      if (guard.isCurrent(req) && !loadedOnce.current) setError(true)
      return false
    } finally {
      if (guard.isCurrent(req)) setLoading(false)
    }
  }, [guard, uid])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const onRefresh = useCallback(async () => {
    invalidateCache('theory-plan')
    setRefreshing(true)
    try {
      if (!(await load())) toast.show(t('ds.error.refresh'), 'error')
    } finally {
      if (guard.isMounted()) setRefreshing(false)
    }
  }, [load, toast, t, guard])

  async function toggleSpot(classId: string) {
    if (!uid || spotBusy.current.has(classId)) return
    const attending = !rsvp.get(classId)
    spotBusy.current.add(classId)
    setBusyIds(new Set(spotBusy.current))
    const before = rsvp.get(classId)
    setRsvpMap((prev) => new Map(prev).set(classId, attending))
    try {
      await setRsvp(uid, classId, attending)
      toast.show(t(attending ? 'theory.v2.plan.spot.savedToast' : 'theory.v2.plan.spot.cancelledToast'), 'success')
    } catch {
      setRsvpMap((prev) => {
        const m = new Map(prev)
        if (before === undefined) m.delete(classId)
        else m.set(classId, before)
        return m
      })
      toast.show(t('common.error'), 'error')
    } finally {
      spotBusy.current.delete(classId)
      if (guard.isMounted()) setBusyIds(new Set(spotBusy.current))
    }
  }

  const openWebsite = () => WebBrowser.openBrowserAsync(planWebsiteUrl(locale)).catch(() => {})
  const header = <TopBar title={t('theory.v2.plan.title')} />
  const refresh = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.brand} colors={[C.brand]} />

  if (loading) {
    return (
      <Screen header={header} gap={14}>
        <Skeleton width={220} height={14} />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} height={96} radius={18} />
        ))}
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen header={header} refreshControl={refresh}>
        <ErrorState
          onRetry={() => {
            setError(false)
            setLoading(true)
            load()
          }}
        />
      </Screen>
    )
  }

  const days = upcomingByDay(classes)

  return (
    <Screen header={header} gap={14} refreshControl={refresh}>
      <T variant="bodyM" color={C.muted}>{t('theory.v2.plan.subtitle')}</T>

      {days.length === 0 ? (
        <EmptyState icon={CalendarDots} title={t('theory.v2.plan.empty.title')} body={t('theory.v2.plan.empty.body')} />
      ) : (
        days.map((d) => (
          <View key={d.key} style={{ gap: 8 }}>
            <T variant="titleM">{shortDate(d.day, locale)}</T>
            {d.items.map((c) => {
              const title = (locale === 'en' ? c.title_en : c.title_de) || c.title_de || c.title_en
              const start = new Date(c.starts_at)
              const time = t('theory.v2.plan.time', { from: hhmm(start), to: hhmm(classEnd(c)) })
              const info = (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <T variant="caption" color={C.brand}>{time}</T>
                    <T variant="titleM">{title}</T>
                    {c.location ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <MapPin size={14} color={C.dim} />
                        <T variant="bodyS" color={C.muted} style={{ flex: 1 }}>{c.location}</T>
                      </View>
                    ) : null}
                    {c.notes ? <T variant="bodyS" color={C.muted}>{c.notes}</T> : null}
                  </View>
                  {c.topic_id ? <CaretRight size={20} color={C.dim} /> : null}
                </View>
              )
              return (
                <Card key={c.id} radius={16} style={{ gap: 12 }}>
                  {c.topic_id ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${shortDate(d.day, locale)}, ${time}, ${title}`}
                      onPress={() => router.push(`/theory/${c.topic_id}` as any)}
                      style={({ pressed }) => (pressed ? { opacity: 0.85 } : null)}
                    >
                      {info}
                    </Pressable>
                  ) : (
                    info
                  )}
                  {uid && !isAdmin ? (
                    <SpotButton saved={!!rsvp.get(c.id)} busy={busyIds.has(c.id)} onPress={() => toggleSpot(c.id)} />
                  ) : null}
                </Card>
              )
            })}
          </View>
        ))
      )}

      <Button label={t('theory.v2.plan.website')} variant="secondary" iconLeft={ArrowSquareOut} onPress={openWebsite} />
    </Screen>
  )
}

/** "Platz sichern" ↔ "Platz gesichert · Tippen zum Absagen". */
function SpotButton({ saved, busy, onPress }: { saved: boolean; busy: boolean; onPress: () => void }) {
  const { t } = useTranslation()
  const label = t(saved ? 'theory.v2.plan.spot.saved' : 'theory.v2.plan.spot.save')
  const Icon = saved ? CheckCircle : HandWaving
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={saved ? t('theory.v2.plan.spot.cancelHint') : undefined}
      accessibilityState={{ selected: saved, busy }}
      style={({ pressed }) => [
        {
          minHeight: 44,
          paddingVertical: 6,
          borderRadius: 22,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: saved ? C.brand : 'transparent',
          borderWidth: saved ? 0 : 1.5,
          borderColor: C.brand,
        },
        busy ? { opacity: 0.5 } : pressed ? { opacity: 0.85 } : null,
      ]}
    >
      <Icon size={18} color={saved ? C.onBrand : C.brand} weight={saved ? 'fill' : 'bold'} />
      <View style={{ flexShrink: 1, alignItems: 'center' }}>
        <T variant="button" color={saved ? C.onBrand : C.brand} numberOfLines={1}>
          {label}
        </T>
        {saved ? (
          <T variant="caption" color={C.onBrand} numberOfLines={1} style={{ opacity: 0.75 }}>
            {t('theory.v2.plan.spot.cancelHint')}
          </T>
        ) : null}
      </View>
    </Pressable>
  )
}
