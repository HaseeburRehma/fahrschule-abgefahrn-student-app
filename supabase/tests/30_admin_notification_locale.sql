-- ============================================================================
-- Tests for 20261217000001_admin_notification_locale.sql: the school's booking
-- and cancellation notifications follow each admin's language.
-- Uses the admin (…000a) and student s1 (…0001) fixtures from 10_security.sql.
-- ============================================================================
\set ON_ERROR_STOP 1

begin;
alter table public.profiles disable trigger trg_profiles_guard;
update public.profiles set locale = 'en' where id = '00000000-0000-0000-0000-00000000000a';
alter table public.profiles enable trigger trg_profiles_guard;

-- no auth.uid() here, so the triggers see a student (not the school) acting
insert into public.appointments (id, student_id, starts_at)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000001',
          timestamptz '2027-01-12 10:00 Europe/Berlin');
update public.appointments set status = 'cancelled' where id = '00000000-0000-0000-0000-0000000000e1';

do $$
declare n public.notifications;
begin
  select * into n from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and title = 'New appointment request'
      and data->>'appointment_id' = '00000000-0000-0000-0000-0000000000e1';
  if not found then raise exception 'FAIL: English admin got no English request notification'; end if;
  if n.body not like '% requested “Driving lesson” on 12 Jan 2027 at 10:00.' then
    raise exception 'FAIL: English request body is %', n.body;
  end if;

  select * into n from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and title = 'Appointment cancelled'
      and data->>'appointment_id' = '00000000-0000-0000-0000-0000000000e1';
  if not found then raise exception 'FAIL: English admin got no English cancel notification'; end if;
  if n.body not like '% cancelled “Driving lesson” on 12 Jan 2027 at 10:00.' then
    raise exception 'FAIL: English cancel body is %', n.body;
  end if;
end $$;
rollback;

-- German stays the default
begin;
insert into public.appointments (id, student_id, starts_at)
  values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-000000000001',
          timestamptz '2027-01-12 10:00 Europe/Berlin');
do $$
declare n public.notifications;
begin
  select * into n from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000000a' and title = 'Neue Terminanfrage'
      and data->>'appointment_id' = '00000000-0000-0000-0000-0000000000e2';
  if not found then raise exception 'FAIL: German admin got no German request notification'; end if;
  if n.body not like '% hat „Fahrstunde“ am 12.01.2027 um 10:00 angefragt.' then
    raise exception 'FAIL: German request body is %', n.body;
  end if;
end $$;
rollback;

\echo 'admin notification language tests passed'
