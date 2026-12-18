-- ============================================================================
-- Tests for 20261218000003_chat_message_notifications.sql: a student's chat
-- message notifies the school once per burst; the school's own replies don't.
-- Uses the admin (…000a) and student s1 (…0001) fixtures from 10_security.sql.
-- ============================================================================
\set ON_ERROR_STOP 1

begin;
-- the student writes twice in a row, as a real authenticated API user
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
insert into public.chat_messages (student_id, sender_id, from_admin, body)
  values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', false, 'Hallo, ich habe noch keine E-Mail bekommen');
insert into public.chat_messages (student_id, sender_id, from_admin, body)
  values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', false, 'Noch da?');
-- the student cannot see the school's notification
do $$
begin
  if exists (select 1 from public.notifications where type = 'chat') then
    raise exception 'FAIL: student can read the school''s chat notification';
  end if;
end $$;
reset role;

do $$
declare n public.notifications; c int;
begin
  select count(*) into c from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and type = 'chat';
  if c <> 1 then raise exception 'FAIL: expected 1 chat notification for the burst, got %', c; end if;
  select * into n from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and type = 'chat';
  if n.title not like 'Neue Nachricht von %' then raise exception 'FAIL: title is %', n.title; end if;
  if n.body <> 'Hallo, ich habe noch keine E-Mail bekommen' then raise exception 'FAIL: body is %', n.body; end if;
  if n.data->>'route' <> '/admin/chat/00000000-0000-0000-0000-000000000001' then
    raise exception 'FAIL: route is %', n.data->>'route';
  end if;
  if exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-000000000001' and type = 'chat') then
    raise exception 'FAIL: the student was notified of their own message';
  end if;
end $$;

-- the school reads and replies: no notification for its own reply
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
update public.chat_messages set read_at = now() where student_id = '00000000-0000-0000-0000-000000000001';
insert into public.chat_messages (student_id, sender_id, from_admin, body)
  values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', true, 'Wir schicken sie nochmal.');
reset role;

-- after the school has read the thread, the next student message notifies again (long text is cut)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
insert into public.chat_messages (student_id, sender_id, from_admin, body)
  values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', false, repeat('a', 300));
reset role;

do $$
declare c int; b text;
begin
  select count(*) into c from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and type = 'chat';
  if c <> 2 then raise exception 'FAIL: expected 2 chat notifications, got %', c; end if;
  select body into b from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and type = 'chat' and body like 'aaa%';
  if b <> repeat('a', 140) || '…' then raise exception 'FAIL: preview is %', b; end if;
end $$;
rollback;

-- English-speaking admins get English
begin;
alter table public.profiles disable trigger trg_profiles_guard;
update public.profiles set locale = 'en' where id = '00000000-0000-0000-0000-00000000000a';
alter table public.profiles enable trigger trg_profiles_guard;
insert into public.chat_messages (student_id, sender_id, from_admin, body)
  values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', false, 'Hi');
do $$
begin
  if not exists (select 1 from public.notifications
      where user_id = '00000000-0000-0000-0000-00000000000a' and type = 'chat' and title like 'New message from %') then
    raise exception 'FAIL: English admin got no English chat notification';
  end if;
end $$;
rollback;

\echo 'chat message notification tests passed'
