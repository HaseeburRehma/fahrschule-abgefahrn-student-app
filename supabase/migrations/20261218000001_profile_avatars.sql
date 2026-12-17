-- Profile photos.
--
-- profiles.avatar_path points into the private 'avatars' bucket, always inside
-- the person's own folder: '<profile id>/<random>.jpg'. The app shrinks every
-- photo to 512 px JPEG before upload, so files stay small (egress).
--
-- Who sees a photo: the person and active admins. Who writes one: only the
-- person, into their own folder. Admins may delete any photo (and clear
-- avatar_path) to take an unsuitable picture down.
--
-- Idempotent. Run BEFORE deploying the app code that writes avatar_path.

-- ── column ──────────────────────────────────────────────────────────────────
alter table public.profiles add column if not exists avatar_path text;

alter table public.profiles drop constraint if exists profiles_avatar_path_own;
alter table public.profiles add constraint profiles_avatar_path_own check (
  avatar_path is null
  or avatar_path ~ ('^' || id::text || '/[A-Za-z0-9_-]{1,64}\.(jpg|png|webp)$')
);

-- ── bucket ──────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ── storage policies ────────────────────────────────────────────────────────
drop policy if exists "avatars read" on storage.objects;
create policy "avatars read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (select public.is_active_member())
    and ((storage.foldername(name))[1] = auth.uid()::text or (select public.is_admin()))
  );

drop policy if exists "avatars upload own" on storage.objects;
create policy "avatars upload own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (select public.is_active_member())
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars delete" on storage.objects;
create policy "avatars delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (select public.is_active_member())
    and ((storage.foldername(name))[1] = auth.uid()::text or (select public.is_admin()))
  );
