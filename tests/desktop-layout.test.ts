import { describe, expect, it } from 'vitest'

import { DESKTOP_MIN_WIDTH, desktopContentWidth, navActive, sidebarWidth, studentDesktop } from '@/lib/desktop-layout'

describe('studentDesktop', () => {
  it('turns on for signed-in student pages on wide web windows', () => {
    expect(studentDesktop('/home', DESKTOP_MIN_WIDTH, true, true)).toBe(true)
    expect(studentDesktop('/theory/abc', 1440, true, true)).toBe(true)
    expect(studentDesktop('/chat/', 1920, true, true)).toBe(true)
  })

  it('stays off on phones, tablets, native, signed out', () => {
    expect(studentDesktop('/home', DESKTOP_MIN_WIDTH - 1, true, true)).toBe(false)
    expect(studentDesktop('/home', 1440, false, true)).toBe(false)
    expect(studentDesktop('/home', 1440, true, false)).toBe(false)
  })

  it('leaves admin, auth and full-screen flows alone', () => {
    for (const p of ['/admin', '/admin/classes', '/login', '/welcome', '/', '/push-permission', '/reset-password']) {
      expect(studentDesktop(p, 1440, true, true)).toBe(false)
    }
  })
})

describe('desktopContentWidth', () => {
  it('caps at the wide / reading width and shrinks with the window', () => {
    expect(desktopContentWidth(1920, true)).toBe(1280)
    expect(desktopContentWidth(1920, false)).toBe(880)
    expect(desktopContentWidth(1024, true)).toBe(1024 - 84 - 96)
  })

  it('uses the icon rail below 1280 px', () => {
    expect(sidebarWidth(1024)).toBe(84)
    expect(sidebarWidth(1279)).toBe(84)
    expect(sidebarWidth(1280)).toBe(264)
  })
})

describe('navActive', () => {
  it('marks the section of sub-pages but keeps the theory plan separate', () => {
    expect(navActive('/theory/123', '/theory')).toBe(true)
    expect(navActive('/theory/plan', '/theory')).toBe(false)
    expect(navActive('/theory/plan', '/theory/plan')).toBe(true)
    expect(navActive('/booking', '/schedule')).toBe(true)
    expect(navActive('/appointment/9', '/schedule')).toBe(true)
    expect(navActive('/home', '/schedule')).toBe(false)
  })
})
