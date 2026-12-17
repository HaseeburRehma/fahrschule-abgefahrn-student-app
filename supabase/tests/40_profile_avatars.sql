-- ============================================================================
-- Tests for 20261218000001_profile_avatars.sql: profile photos.
-- Students s1 (…0001) and s2 (…0002) and the admin (…000a) come from 10_security.sql.
-- ============================================================================
\set ON_ERROR_STOP 1

-- The bucket is private, 1 MB, images only.
do $$
declare b storage.buckets;
begin
  select * into b from storage.buckets where id = 'avatars';
  if not found or b.public or b.file_size_limit <> 1048576
     or b.allowed_mime_types <> array['image/jpeg', 'image/png', 'image/webp'] then
    raise exception 'FAIL: avatars bucket is %', row_to_json(b);
  end if;
end $$;

-- Files: s1's photo, s2's photo, the admin's photo (written as the service role).
insert into storage.objects (bucket_id, name) values
  ('avatars', '00000000-0000-0000-0000-000000000001/a1.jpg'),
  ('avatars', '00000000-0000-0000-0000-000000000002/b2.jpg'),
  ('avatars', '00000000-0000-0000-0000-00000000000a/ad.jpg');

-- ── a student ───────────────────────────────────────────────────────────────
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'avatars';
  if n <> 1 then raise exception 'FAIL: a student sees % photos, expected only their own', n; end if;

  -- own photo: allowed
  update public.profiles set avatar_path = '00000000-0000-0000-0000-000000000001/k7_x-1.jpg'
    where id = '00000000-0000-0000-0000-000000000001';

  -- someone else's folder, path tricks, other file types: refused by the check
  begin
    update public.profiles set avatar_path = '00000000-0000-0000-0000-000000000002/b2.jpg'
      where id = '00000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: avatar_path accepted another person''s folder';
  exception when check_violation then null; end;
  begin
    update public.profiles set avatar_path = '00000000-0000-0000-0000-000000000001/../x.jpg'
      where id = '00000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: avatar_path accepted ..';
  exception when check_violation then null; end;
  begin
    update public.profiles set avatar_path = '00000000-0000-0000-0000-000000000001/x.svg'
      where id = '00000000-0000-0000-0000-000000000001';
    raise exception 'FAIL: avatar_path accepted an svg';
  exception when check_violation then null; end;

  -- another student's row stays out of reach (RLS)
  update public.profiles set avatar_path = null where id = '00000000-0000-0000-0000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: a student changed another student''s photo'; end if;
end $$;

-- upload: own folder yes, someone else's no
insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-000000000001/new.jpg');
do $$
begin
  insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-000000000002/evil.jpg');
  raise exception 'FAIL: a student uploaded into another folder';
exception when insufficient_privilege then null;
end $$;

-- delete: someone else's photo is untouched
do $$
declare n int;
begin
  delete from storage.objects where bucket_id = 'avatars' and name like '00000000-0000-0000-0000-000000000002/%';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: a student deleted another student''s photo'; end if;
end $$;
rollback;

-- ── a deactivated student loses access to photos ────────────────────────────
begin;
select set_config('request.jwt.claims', '{}', true);
alter table public.profiles disable trigger trg_profiles_guard;
update public.profiles set is_active = false where id = '00000000-0000-0000-0000-000000000001';
alter table public.profiles enable trigger trg_profiles_guard;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'avatars';
  if n <> 0 then raise exception 'FAIL: a deactivated student still sees % photos', n; end if;
end $$;
do $$
begin
  insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-000000000001/z.jpg');
  raise exception 'FAIL: a deactivated student uploaded a photo';
exception when insufficient_privilege then null;
end $$;
rollback;

-- ── an admin sees every photo and may take one down ─────────────────────────
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'avatars';
  if n <> 3 then raise exception 'FAIL: admin sees % photos, expected 3', n; end if;
  delete from storage.objects where bucket_id = 'avatars' and name = '00000000-0000-0000-0000-000000000002/b2.jpg';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: admin could not delete a student photo'; end if;
end $$;
-- …but never uploads into a student's folder
do $$
begin
  insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-000000000002/admin.jpg');
  raise exception 'FAIL: admin uploaded into a student folder';
exception when insufficient_privilege then null;
end $$;
rollback;

-- ── anon sees nothing ───────────────────────────────────────────────────────
begin;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  select count(*) into n from storage.objects where bucket_id = 'avatars';
  if n <> 0 then raise exception 'FAIL: anon sees % photos', n; end if;
exception when insufficient_privilege then null; -- no grant at all is fine too
end $$;
rollback;

delete from storage.objects where bucket_id = 'avatars';
\echo 'profile avatar tests passed'
