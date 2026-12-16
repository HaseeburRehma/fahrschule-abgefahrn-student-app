import { describe, expect, it } from 'vitest'

import { authWebMode, CARD_MIN_WIDTH, SPLIT_MIN_WIDTH } from '@/lib/auth/web-layout'

describe('authWebMode', () => {
  it('keeps phones and native apps full-screen', () => {
    expect(authWebMode('/login', 390, true)).toBe('full')
    expect(authWebMode('/login', CARD_MIN_WIDTH - 1, true)).toBe('full')
    expect(authWebMode('/login', 1440, false)).toBe('full')
  })

  it('uses a card on tablets and the split layout on desktops', () => {
    expect(authWebMode('/login', CARD_MIN_WIDTH, true)).toBe('card')
    expect(authWebMode('/signup', 1024, true)).toBe('card')
    expect(authWebMode('/welcome', SPLIT_MIN_WIDTH, true)).toBe('split')
    expect(authWebMode('/forgot/', 1920, true)).toBe('split')
  })

  it('leaves signed-in screens alone', () => {
    expect(authWebMode('/home', 1440, true)).toBe('full')
    expect(authWebMode('/admin/classes', 1440, true)).toBe('full')
    expect(authWebMode('/', 1440, true)).toBe('full')
    expect(authWebMode(null, 1440, true)).toBe('full')
  })
})
