-- Grouped lists for the admin screens, so they can page through everything.
--
-- 1. admin_chat_conversations(): one row per student thread (newest message +
--    unread count). Before, the app grouped the newest 1000 messages itself,
--    so a quiet thread behind 1000 newer messages vanished from the list.
-- 2. admin_sent_notifications(): sent notifications grouped back into batches
--    (same title/body/type in the same minute) with a recipient count. Before,
--    the app grouped the newest 500 rows: one message to 500 students filled it.
--
-- security invoker: the caller's RLS applies (admins see everything, a student
-- only their own rows). Idempotent.

create or replace function public.admin_chat_conversations()
returns table (student_id uuid, last_body text, last_at timestamptz, unread int)
language sql
stable
security invoker
set search_path = public
as $$
  select l.student_id, l.body, l.created_at, coalesce(u.n, 0)::int
  from (
    select distinct on (m.student_id) m.student_id, m.body, m.created_at
    from public.chat_messages m
    order by m.student_id, m.created_at desc
  ) l
  left join (
    select m.student_id, count(*) as n
    from public.chat_messages m
    where not m.from_admin and m.read_at is null
    group by m.student_id
  ) u on u.student_id = l.student_id
  order by l.created_at desc, l.student_id;
$$;

revoke all on function public.admin_chat_conversations() from public, anon;
grant execute on function public.admin_chat_conversations() to authenticated;

create or replace function public.admin_sent_notifications()
returns table (title text, body text, type text, created_at timestamptz, recipients int)
language sql
stable
security invoker
set search_path = public
as $$
  select n.title, n.body, n.type::text, max(n.created_at), count(*)::int
  from public.notifications n
  group by n.title, n.body, n.type, date_trunc('minute', n.created_at)
  order by max(n.created_at) desc, n.title;
$$;

revoke all on function public.admin_sent_notifications() from public, anon;
grant execute on function public.admin_sent_notifications() to authenticated;
