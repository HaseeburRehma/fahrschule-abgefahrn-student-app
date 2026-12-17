-- ============================================================================
-- Tests for 20261218000002_admin_list_functions.sql: chat threads + sent batches.
-- Students s1 (…0001) and s2 (…0002) and the admin (…000a) come from 10_security.sql.
-- ============================================================================
\set ON_ERROR_STOP 1

begin;
select set_config('request.jwt.claims', '{}', true);
insert into public.chat_messages (student_id, sender_id, from_admin, body, created_at, read_at) values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', false, 's1 old',  '2026-01-01 10:00+00', null),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', true,  's1 reply', '2026-01-01 11:00+00', null),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', false, 's1 new',  '2026-01-02 09:00+00', null),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', false, 's2 read', '2026-01-03 09:00+00', now());
-- 1200 newer messages in s2's thread: s1's thread must still be listed
insert into public.chat_messages (student_id, sender_id, from_admin, body, created_at, read_at)
  select '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', true, 'bulk ' || g,
         timestamptz '2026-02-01' + g * interval '1 minute', null
  from generate_series(1, 1200) g;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$
declare r record; n int;
begin
  select count(*) into n from public.admin_chat_conversations();
  if n <> 2 then raise exception 'FAIL: admin sees % threads, expected 2', n; end if;

  select * into r from public.admin_chat_conversations() limit 1;
  if r.student_id <> '00000000-0000-0000-0000-000000000002' or r.last_body <> 'bulk 1200' or r.unread <> 0 then
    raise exception 'FAIL: newest thread first, got %', row_to_json(r);
  end if;

  select * into r from public.admin_chat_conversations() where student_id = '00000000-0000-0000-0000-000000000001';
  if r.last_body <> 's1 new' or r.unread <> 2 then
    raise exception 'FAIL: s1 thread is %', row_to_json(r);
  end if;
end $$;

-- a student only gets their own thread back
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.admin_chat_conversations();
  if n <> 1 then raise exception 'FAIL: a student sees % threads', n; end if;
  select count(*) into n from public.admin_chat_conversations() where student_id <> '00000000-0000-0000-0000-000000000001';
  if n <> 0 then raise exception 'FAIL: a student sees another thread'; end if;
end $$;
rollback;

-- anon may not call it
begin;
set local role anon;
do $$
begin
  perform public.admin_chat_conversations();
  raise exception 'FAIL: anon called admin_chat_conversations';
exception when insufficient_privilege then null;
end $$;
rollback;

-- ── sent notifications come back as batches ─────────────────────────────────
begin;
select set_config('request.jwt.claims', '{}', true);
delete from public.notifications;
-- one message to 600 recipients (more than the old 500-row window) + one older single
insert into public.notifications (user_id, title, body, type, created_at)
  select case when g % 2 = 0 then '00000000-0000-0000-0000-000000000001'::uuid else '00000000-0000-0000-0000-000000000002'::uuid end,
         'Prüfung', 'Bitte Ausweis mitbringen', 'general', timestamptz '2026-03-01 10:00:05+00' + (g % 40) * interval '1 second'
  from generate_series(1, 600) g;
insert into public.notifications (user_id, title, body, type, created_at)
  values ('00000000-0000-0000-0000-000000000001', 'Alt', null, 'general', '2026-02-01 08:00+00');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$
declare r record; n int;
begin
  select count(*) into n from public.admin_sent_notifications();
  if n <> 2 then raise exception 'FAIL: % batches, expected 2', n; end if;
  select * into r from public.admin_sent_notifications() limit 1;
  if r.title <> 'Prüfung' or r.recipients <> 600 then raise exception 'FAIL: first batch is %', row_to_json(r); end if;
end $$;

-- a student only counts their own rows
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
do $$
declare r record;
begin
  select * into r from public.admin_sent_notifications() where title = 'Prüfung';
  if r.recipients <> 300 then raise exception 'FAIL: a student counted % rows', r.recipients; end if;
end $$;
rollback;

\echo 'admin list function tests passed'
