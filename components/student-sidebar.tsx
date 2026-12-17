/**
 * Desktop web navigation for the student app (≥ 1024 px). Replaces the bottom tab bar
 * and stays visible on every signed-in student page, including detail pages.
 * From 1280 px: full sidebar with labels; 1024–1279 px: a slim icon rail.
 */

import React from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { SvgXml } from 'react-native-svg'
import { router, usePathname } from 'expo-router'
import type { Icon as PhosphorIcon } from 'phosphor-react-native'
import { Bell } from 'phosphor-react-native/src/icons/Bell'
import { BookOpen } from 'phosphor-react-native/src/icons/BookOpen'
import { CalendarCheck } from 'phosphor-react-native/src/icons/CalendarCheck'
import { CalendarDots } from 'phosphor-react-native/src/icons/CalendarDots'
import { CaretRight } from 'phosphor-react-native/src/icons/CaretRight'
import { ChartLineUp } from 'phosphor-react-native/src/icons/ChartLineUp'
import { ChatCircleDots } from 'phosphor-react-native/src/icons/ChatCircleDots'
import { FileText } from 'phosphor-react-native/src/icons/FileText'
import { GraduationCap } from 'phosphor-react-native/src/icons/GraduationCap'
import { House } from 'phosphor-react-native/src/icons/House'
import { Info } from 'phosphor-react-native/src/icons/Info'
import { Plus } from 'phosphor-react-native/src/icons/Plus'
import { ShieldCheck } from 'phosphor-react-native/src/icons/ShieldCheck'

import { C, GLOW, Logo, T } from '@/components/ds'
import { AvatarPhoto } from '@/components/avatar-photo'
import { LOGO_FULL_XML } from '@/components/ds/logo-xml'
import { Pressable } from '@/components/ds/pressable'
import { useT } from '@/lib/i18n'
import { useUser } from '@/lib/user-context'
import { useNotifications } from '@/lib/notifications-context'
import { useChatUnread } from '@/lib/use-chat-unread'
import { SIDEBAR_FULL_MIN_WIDTH, navActive, sidebarWidth } from '@/lib/desktop-layout'

/** The tyre mark of the logo (its first 32×32 px) for the icon rail. */
const LOGO_MARK_XML = LOGO_FULL_XML.replace('width="158" height="32" viewBox="0 0 158 32"', 'width="32" height="32" viewBox="0 0 32 32"')

type Item = { href: string; label: string; icon: PhosphorIcon; badge?: number }
type Group = { title?: string; items: Item[] }

const ACTIVE_BG = 'rgba(0,255,36,0.10)'

function Badge({ n, dot }: { n: number; dot?: boolean }) {
  if (dot) {
    return <View style={{ position: 'absolute', top: 8, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: C.brand, borderWidth: 2, borderColor: C.card }} />
  }
  return (
    <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' }}>
      <T variant="nav" color={C.onBrand}>{n > 9 ? '9+' : String(n)}</T>
    </View>
  )
}

function NavItem({ item, active, rail }: { item: Item; active: boolean; rail: boolean }) {
  const Icon = item.icon
  return (
    <Pressable
      onPress={() => router.navigate(item.href as any)}
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      accessibilityLabel={item.badge ? `${item.label} (${item.badge})` : item.label}
    >
      {({ hovered }: any) => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: rail ? 'center' : 'flex-start',
            gap: 12,
            height: 44,
            paddingHorizontal: rail ? 0 : 12,
            borderRadius: 12,
            backgroundColor: active ? ACTIVE_BG : hovered ? C.surface : 'transparent',
          }}
        >
          {active && !rail ? (
            <View style={{ position: 'absolute', left: 0, top: 11, bottom: 11, width: 3, borderRadius: 2, backgroundColor: C.brand }} />
          ) : null}
          <Icon size={22} color={active ? C.brand : hovered ? C.white : C.muted} weight={active ? 'fill' : 'regular'} />
          {rail ? null : (
            <T variant="labelL" color={active ? C.brand : hovered ? C.white : '#D6DBD6'} numberOfLines={1} style={{ flex: 1 }}>
              {item.label}
            </T>
          )}
          {item.badge ? <Badge n={item.badge} dot={rail} /> : null}
        </View>
      )}
    </Pressable>
  )
}

/** Primary action: request a driving lesson (full button, or a round "+" on the rail). */
function RequestButton({ rail, label }: { rail: boolean; label: string }) {
  return (
    <Pressable onPress={() => router.navigate('/booking' as any)} accessibilityRole="button" accessibilityLabel={label}>
      {({ hovered, pressed }: any) => (
        <View
          style={[
            {
              height: 44,
              width: rail ? 44 : undefined,
              alignSelf: rail ? 'center' : 'stretch',
              borderRadius: rail ? 22 : 14,
              backgroundColor: C.brand,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              opacity: pressed ? 0.85 : 1,
            },
            hovered ? GLOW.button : null,
          ]}
        >
          <Plus size={18} color={C.onBrand} weight="bold" />
          {rail ? null : <T variant="labelL" color={C.onBrand}>{label}</T>}
        </View>
      )}
    </Pressable>
  )
}

export function StudentSidebar() {
  const t = useT()
  const pathname = usePathname()
  const { width } = useWindowDimensions()
  const rail = width < SIDEBAR_FULL_MIN_WIDTH
  const { profile, isAdmin } = useUser()
  const { unreadCount } = useNotifications()
  const chatUnread = useChatUnread()

  const groups: Group[] = [
    {
      items: [
        { href: '/home', label: t('nav.home'), icon: House },
        { href: '/chat', label: t('nav.chat'), icon: ChatCircleDots, badge: chatUnread },
        { href: '/notifications', label: t('home.v2.notifications'), icon: Bell, badge: unreadCount },
      ],
    },
    {
      title: t('nav.group.learn'),
      items: [
        { href: '/theory', label: t('nav.theory'), icon: BookOpen },
        { href: '/theory/plan', label: t('theory.v2.plan.title'), icon: CalendarCheck },
        { href: '/progress', label: t('nav.progress'), icon: ChartLineUp },
      ],
    },
    {
      title: t('nav.group.drive'),
      items: [
        { href: '/schedule', label: t('nav.schedule'), icon: CalendarDots },
        { href: '/exams', label: t('profile.v2.exams'), icon: GraduationCap },
      ],
    },
    {
      title: t('nav.group.more'),
      items: [
        { href: '/documents', label: t('profile.v2.documents'), icon: FileText },
        { href: '/info', label: t('profile.v2.info'), icon: Info },
        ...(isAdmin ? [{ href: '/admin', label: t('profile.v2.admin'), icon: ShieldCheck }] : []),
      ],
    },
  ]

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim()
  const email = profile?.email ?? ''
  const profileActive = navActive(pathname, '/profile') || pathname === '/edit-profile'
  const initial = (name || email || '?').charAt(0).toUpperCase()

  return (
    <View
      style={{
        width: sidebarWidth(width),
        alignSelf: 'stretch',
        backgroundColor: C.card,
        borderRightWidth: 1,
        borderRightColor: C.line,
      }}
    >
      <View style={{ paddingHorizontal: rail ? 0 : 24, paddingTop: 26, paddingBottom: 22, alignItems: rail ? 'center' : 'flex-start' }}>
        {rail ? <SvgXml xml={LOGO_MARK_XML} width={34} height={34} /> : <Logo width={170} />}
      </View>
      <View style={{ paddingHorizontal: rail ? 0 : 16, paddingBottom: 18 }}>
        <RequestButton rail={rail} label={t('schedule.v2.add')} />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: rail ? 18 : 16, paddingBottom: 16, gap: 18 }}
        showsVerticalScrollIndicator={false}
      >
        {groups.map((g, gi) => (
          <View key={gi} style={{ gap: 2 }}>
            {g.title ? (
              rail ? (
                <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: 6, marginBottom: 8 }} />
              ) : (
                <T variant="labelM" color={C.dim} style={{ paddingHorizontal: 12, marginBottom: 6, letterSpacing: 1 }}>
                  {g.title.toUpperCase()}
                </T>
              )
            ) : null}
            {g.items.map((i) => (
              <NavItem key={i.href} item={i} active={navActive(pathname, i.href)} rail={rail} />
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: C.line, padding: rail ? 12 : 14 }}>
        <Pressable onPress={() => router.navigate('/profile' as any)} accessibilityRole="link" accessibilityLabel={t('nav.profile')}>
          {({ hovered }: any) => (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: rail ? 'center' : 'flex-start',
                gap: 12,
                padding: rail ? 6 : 10,
                borderRadius: 14,
                backgroundColor: profileActive ? ACTIVE_BG : hovered ? C.surface : 'transparent',
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: C.tile,
                  borderWidth: 1,
                  borderColor: profileActive ? C.brand : C.lineGreen,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T variant="titleM" color={C.brand}>{initial}</T>
                <AvatarPhoto path={profile?.avatar_path} />
              </View>
              {rail ? null : (
                <>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T variant="labelL" numberOfLines={1}>{name || t('nav.profile')}</T>
                    {email ? <T variant="caption" color={C.dim} numberOfLines={1}>{email}</T> : null}
                  </View>
                  <CaretRight size={18} color={C.dim} />
                </>
              )}
            </View>
          )}
        </Pressable>
      </View>
    </View>
  )
}
