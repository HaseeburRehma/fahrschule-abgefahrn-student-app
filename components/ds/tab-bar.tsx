/**
 * Figma "BottomNav" (1269:1271): #121412, 1px top line, 5 items, green 22×3 indicator,
 * 26px Phosphor icon (fill + glow when active), Nav label.
 * Plus a Chat button after "Termine": opens the full-screen chat (students) or the
 * chat inbox (admins) and shows the unread count.
 */

import React from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Icon as PhosphorIcon } from 'phosphor-react-native'
import { BookOpen } from 'phosphor-react-native/src/icons/BookOpen'
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots'
import { ChatCircleDots } from 'phosphor-react-native/src/icons/ChatCircleDots'
import { ChartLineUp } from 'phosphor-react-native/src/icons/ChartLineUp'
import { House } from 'phosphor-react-native/src/icons/House'
import { User } from 'phosphor-react-native/src/icons/User'

import { C, GLOW } from './tokens'
import { useDesktop } from './desktop'
import { T } from './primitives'
import { useT } from '@/lib/i18n'
import { useUser } from '@/lib/user-context'
import { useChatUnread } from '@/lib/use-chat-unread'

const ITEMS: Record<string, { icon: PhosphorIcon; label: string }> = {
  home: { icon: House, label: 'nav.home' },
  theory: { icon: BookOpen, label: 'nav.theory' },
  schedule: { icon: CalendarDots, label: 'nav.schedule' },
  progress: { icon: ChartLineUp, label: 'nav.progress' },
  profile: { icon: User, label: 'nav.profile' },
}

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const t = useT()
  const { isAdmin } = useUser()
  const unread = useChatUnread()
  // desktop web: the sidebar (components/student-sidebar.tsx) replaces the bottom bar
  const desktop = useDesktop()
  const chatButton = (
    <Pressable
      key="chat"
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? t('nav.chatUnread', { n: unread }) : t('nav.chat')}
      onPress={() => router.push((isAdmin ? '/admin/chat' : '/chat') as any)}
      style={{ flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 5 }}
    >
      <View style={{ width: 22, height: 3 }} />
      <View>
        <ChatCircleDots size={26} color={C.dim} />
        {unread > 0 ? (
          <View
            style={{
              position: 'absolute',
              top: -4,
              right: -9,
              minWidth: 18,
              height: 18,
              paddingHorizontal: 4,
              borderRadius: 9,
              backgroundColor: C.brand,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T variant="nav" color={C.onBrand}>{unread > 9 ? '9+' : String(unread)}</T>
          </View>
        ) : null}
      </View>
      <T variant="nav" color={C.dim} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ maxWidth: '100%' }}>
        {t('nav.chat')}
      </T>
    </Pressable>
  )
  if (desktop) return null
  return (
    <View style={[{ backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingBottom: Math.max(insets.bottom - 6, 6) }, GLOW.nav]}>
      <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 6, paddingHorizontal: 6 }}>
        {state.routes.flatMap((route, index) => {
          const item = ITEMS[route.name]
          if (!item) return []
          const active = state.index === index
          const Icon = item.icon
          const color = active ? C.brand : C.dim
          const tab = (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t(item.label)}
              onPress={() => {
                const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                if (!active && !e.defaultPrevented) navigation.navigate(route.name as never)
              }}
              style={{ flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 5 }}
            >
              <View style={{ width: 22, height: 3, borderRadius: 2, backgroundColor: active ? C.brand : 'transparent' }} />
              <View style={active ? { ...GLOW.tile, shadowOpacity: 0.55, shadowRadius: 9, elevation: 0 } : null}>
                <Icon size={26} color={color} weight={active ? 'fill' : 'regular'} />
              </View>
              {/* "Fortschritt" is wider than a 320pt-wide tab slot — shrink instead of "Fortsch…" */}
              <T variant="nav" color={color} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ maxWidth: '100%' }}>
                {t(item.label)}
              </T>
            </Pressable>
          )
          return route.name === 'schedule' ? [tab, chatButton] : [tab]
        })}
      </View>
    </View>
  )
}
