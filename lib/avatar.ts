/**
 * Profile photos (migration 20261218000001_profile_avatars.sql).
 *
 * Stored in the private 'avatars' bucket as '<profile id>/<random>.jpg'.
 * Every photo is cropped to a square and shrunk to 512 px JPEG on the device
 * before upload, so files stay around 30–80 KB (storage egress).
 *
 * Phones need the photo picker and resizer inside the app binary (1.0.3+).
 * Older binaries load this file through an OTA update without them, so the
 * native modules are only touched after `canPickAvatar()` said they exist.
 */
import { Platform } from 'react-native'
import { requireOptionalNativeModule } from 'expo'

import { getSupabase } from '@/lib/supabase/client'
import { base64ToBytes } from '@/lib/documents'

export const AVATAR_PX = 512
const BUCKET = 'avatars'
/** Signed links live an hour; one link per photo is reused for 50 minutes so
 * the browser / app image cache can serve repeat views without a download. */
const LINK_TTL_S = 3600
const LINK_REUSE_MS = 50 * 60_000

/** Matches the check constraint profiles_avatar_path_own. */
export function isOwnAvatarPath(userId: string, path: string | null | undefined): boolean {
  if (!path) return false
  const esc = userId.replace(/[^0-9a-f-]/gi, '')
  return esc.length === 36 && new RegExp(`^${esc}/[A-Za-z0-9_-]{1,64}\\.(jpg|png|webp)$`).test(path)
}

/** New storage name for a user's photo (never derived from the picked file's name). */
export function newAvatarPath(userId: string, now = Date.now(), rand = Math.random()): string {
  return `${userId}/${now.toString(36)}-${rand.toString(36).slice(2, 10) || '0'}.jpg`
}

/** Square crop in the middle of a w×h picture, then at most AVATAR_PX wide. */
export function avatarActions(width: number, height: number) {
  const actions: ({ crop: { originX: number; originY: number; width: number; height: number } } | { resize: { width: number } })[] = []
  let side = AVATAR_PX
  if (width > 0 && height > 0) {
    side = Math.min(width, height)
    if (width !== height) {
      actions.push({ crop: { originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side } })
    }
  }
  actions.push({ resize: { width: Math.min(AVATAR_PX, side) } })
  return actions
}

/** True where this build can pick + shrink a photo (always on web; phones from app 1.0.3). */
export function canPickAvatar(): boolean {
  if (Platform.OS === 'web') return true
  return !!requireOptionalNativeModule('ExponentImagePicker') && !!requireOptionalNativeModule('ExpoImageManipulator')
}

/**
 * Let the user choose a photo and return it as a small square JPEG.
 * null = cancelled. Throws 'unsupported' on builds without the modules.
 */
export async function pickAvatarJpeg(): Promise<Uint8Array | null> {
  if (!canPickAvatar()) throw new Error('unsupported')
  // Loaded only here: importing them on an old binary would throw at startup.
  const ImagePicker = require('expo-image-picker') as typeof import('expo-image-picker')
  const Manipulator = require('expo-image-manipulator') as typeof import('expo-image-manipulator')
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: Platform.OS !== 'web',
    aspect: [1, 1],
    quality: 1,
    exif: false,
  })
  if (res.canceled || !res.assets?.[0]) return null
  const asset = res.assets[0]
  const out = await Manipulator.manipulateAsync(asset.uri, avatarActions(asset.width ?? 0, asset.height ?? 0) as any, {
    compress: 0.8,
    format: Manipulator.SaveFormat.JPEG,
    base64: true,
  })
  if (!out.base64) throw new Error('resize_failed')
  return base64ToBytes(out.base64.replace(/^data:[^,]*,/, ''))
}

/** Upload a prepared JPEG as the user's photo; the old file is removed afterwards. */
export async function saveAvatar(userId: string, jpeg: Uint8Array, oldPath?: string | null): Promise<string> {
  if (jpeg.byteLength === 0 || jpeg.byteLength > 1024 * 1024) throw new Error('too_large')
  const supabase = getSupabase()
  const path = newAvatarPath(userId)
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, jpeg as any, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (upErr) throw upErr
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId)
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]).catch(() => {})
    throw error
  }
  if (oldPath && oldPath !== path && isOwnAvatarPath(userId, oldPath)) {
    await supabase.storage.from(BUCKET).remove([oldPath]).catch(() => {})
  }
  forgetAvatarLink(oldPath)
  return path
}

/** Remove a photo. Admins may also take down a student's photo (they pass that student's id). */
export async function removeAvatar(userId: string, path: string | null | undefined): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', userId)
  if (error) throw error
  if (path && isOwnAvatarPath(userId, path)) await supabase.storage.from(BUCKET).remove([path]).catch(() => {})
  forgetAvatarLink(path)
}

// ── signed links, one per photo, reused ──────────────────────────────────────
const links = new Map<string, { url: string; at: number }>()
const pending = new Map<string, Promise<string | null>>()
let batch: Set<string> | null = null
let batchRun: Promise<void> | null = null

function fresh(path: string): string | null {
  const hit = links.get(path)
  return hit && Date.now() - hit.at < LINK_REUSE_MS ? hit.url : null
}

export function forgetAvatarLink(path: string | null | undefined) {
  if (path) links.delete(path)
}

/** Clear every remembered link (sign-out). */
export function clearAvatarLinks() {
  links.clear()
  pending.clear()
}

/**
 * Signed link for a photo. Calls made in the same moment (a list of 50 rows)
 * are signed together in one request.
 */
export function avatarUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return Promise.resolve(null)
  const known = fresh(path)
  if (known) return Promise.resolve(known)
  const inFlight = pending.get(path)
  if (inFlight) return inFlight
  if (!batch) {
    batch = new Set()
    const mine = batch
    batchRun = Promise.resolve().then(async () => {
      batch = null
      const paths = [...mine]
      try {
        const { data } = await getSupabase().storage.from(BUCKET).createSignedUrls(paths, LINK_TTL_S)
        for (const row of data ?? []) {
          if (row.signedUrl && row.path) links.set(row.path, { url: row.signedUrl, at: Date.now() })
        }
      } catch {
        /* no photo is fine: the initial shows instead */
      } finally {
        for (const p of paths) pending.delete(p)
      }
    })
  }
  batch.add(path)
  const p = batchRun!.then(() => fresh(path))
  pending.set(path, p)
  return p
}
