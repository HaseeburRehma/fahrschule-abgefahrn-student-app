import { beforeEach, describe, expect, it, vi } from 'vitest'

// Fake Supabase: records storage + table calls; failures switchable per test.
const log: { signed: string[][]; uploads: string[]; removed: string[][]; updates: any[] } = {
  signed: [],
  uploads: [],
  removed: [],
  updates: [],
}
let updateError: any = null

vi.mock('@/lib/supabase/client', () => ({
  getSupabase: () => ({
    from: () => {
      const b: any = {
        patch: null,
        update: (p: any) => ((b.patch = p), b),
        eq: () => b,
        then: (res: (v: any) => void) => {
          log.updates.push(b.patch)
          res({ error: updateError })
        },
      }
      return b
    },
    storage: {
      from: () => ({
        upload: async (path: string) => (log.uploads.push(path), { error: null }),
        remove: async (paths: string[]) => (log.removed.push(paths), { error: null }),
        createSignedUrls: async (paths: string[]) => {
          log.signed.push(paths)
          return { data: paths.map((p) => ({ path: p, signedUrl: `https://x/${p}?t=1` })), error: null }
        },
      }),
    },
  }),
}))
vi.mock('react-native', () => ({ Linking: {}, Platform: { OS: 'ios' } }))
vi.mock('expo-web-browser', () => ({}))
let nativeModules = false
vi.mock('expo', () => ({ requireOptionalNativeModule: () => (nativeModules ? {} : null) }))

import {
  AVATAR_PX,
  avatarActions,
  avatarUrl,
  canPickAvatar,
  clearAvatarLinks,
  isOwnAvatarPath,
  newAvatarPath,
  removeAvatar,
  saveAvatar,
} from '../lib/avatar'

const U = '0f8fad5b-d9cb-469f-a165-70867728950e'
const OTHER = '7c9e6679-7425-40de-944b-e07fc1f90ae7'

beforeEach(() => {
  log.signed = []
  log.uploads = []
  log.removed = []
  log.updates = []
  updateError = null
  clearAvatarLinks()
})

describe('avatar paths', () => {
  it('a new path always sits in the user\'s own folder and passes the DB rule', () => {
    for (let i = 0; i < 50; i++) {
      const p = newAvatarPath(U)
      expect(p.startsWith(`${U}/`)).toBe(true)
      expect(isOwnAvatarPath(U, p)).toBe(true)
    }
    expect(isOwnAvatarPath(U, newAvatarPath(U, 0, 0))).toBe(true)
  })

  it('refuses other folders, traversal and odd types', () => {
    expect(isOwnAvatarPath(U, `${OTHER}/a.jpg`)).toBe(false)
    expect(isOwnAvatarPath(U, `${U}/../a.jpg`)).toBe(false)
    expect(isOwnAvatarPath(U, `${U}/a/b.jpg`)).toBe(false)
    expect(isOwnAvatarPath(U, `${U}/a.svg`)).toBe(false)
    expect(isOwnAvatarPath(U, null)).toBe(false)
    expect(isOwnAvatarPath('not-a-uuid', 'not-a-uuid/a.jpg')).toBe(false)
  })
})

describe('avatarActions', () => {
  it('crops a landscape picture to the middle square, then shrinks', () => {
    expect(avatarActions(4000, 3000)).toEqual([
      { crop: { originX: 500, originY: 0, width: 3000, height: 3000 } },
      { resize: { width: AVATAR_PX } },
    ])
  })
  it('never enlarges a small square picture', () => {
    expect(avatarActions(200, 200)).toEqual([{ resize: { width: 200 } }])
  })
  it('unknown size: just caps the width', () => {
    expect(avatarActions(0, 0)).toEqual([{ resize: { width: AVATAR_PX } }])
  })
})

describe('canPickAvatar', () => {
  it('is false on a phone build without the native modules (OTA onto 1.0.2)', () => {
    nativeModules = false
    expect(canPickAvatar()).toBe(false)
  })
  it('is true once the build has them', () => {
    nativeModules = true
    expect(canPickAvatar()).toBe(true)
  })
})

describe('avatarUrl', () => {
  it('signs a whole list in one request and reuses links', async () => {
    const paths = Array.from({ length: 30 }, (_, i) => `${U}/p${i}.jpg`)
    const urls = await Promise.all(paths.map((p) => avatarUrl(p)))
    expect(log.signed).toHaveLength(1)
    expect(log.signed[0]).toHaveLength(30)
    expect(urls[3]).toBe(`https://x/${U}/p3.jpg?t=1`)
    await Promise.all(paths.map((p) => avatarUrl(p)))
    expect(log.signed).toHaveLength(1)
  })
  it('the same photo twice in one moment is signed once', async () => {
    await Promise.all([avatarUrl(`${U}/a.jpg`), avatarUrl(`${U}/a.jpg`)])
    expect(log.signed).toEqual([[`${U}/a.jpg`]])
  })
  it('no path, no request', async () => {
    expect(await avatarUrl(null)).toBeNull()
    expect(log.signed).toHaveLength(0)
  })
})

describe('saveAvatar / removeAvatar', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])

  it('uploads, points the profile at it and deletes the old photo', async () => {
    const path = await saveAvatar(U, jpeg, `${U}/old.jpg`)
    expect(log.uploads).toEqual([path])
    expect(log.updates).toEqual([{ avatar_path: path }])
    expect(log.removed).toEqual([[`${U}/old.jpg`]])
  })

  it('never deletes a file outside the user\'s folder', async () => {
    await saveAvatar(U, jpeg, `${OTHER}/old.jpg`)
    expect(log.removed).toEqual([])
  })

  it('removes the new upload again when the profile update fails', async () => {
    updateError = { message: 'nope' }
    await expect(saveAvatar(U, jpeg, `${U}/old.jpg`)).rejects.toBeTruthy()
    expect(log.removed).toEqual([[log.uploads[0]]])
  })

  it('refuses empty or oversized files before any upload', async () => {
    await expect(saveAvatar(U, new Uint8Array(0))).rejects.toThrow('too_large')
    await expect(saveAvatar(U, new Uint8Array(1024 * 1024 + 1))).rejects.toThrow('too_large')
    expect(log.uploads).toEqual([])
  })

  it('remove clears the column first, then the file', async () => {
    await removeAvatar(U, `${U}/a.jpg`)
    expect(log.updates).toEqual([{ avatar_path: null }])
    expect(log.removed).toEqual([[`${U}/a.jpg`]])
  })
})
