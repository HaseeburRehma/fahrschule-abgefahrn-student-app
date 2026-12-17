-- School-facing appointment notifications in each admin's language (profiles.locale),
-- like the student-facing ones (20261007000002). German stays the default.

create or replace function public.notify_admins_new_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare sname text;
begin
  if public.is_admin() then
    return new;  -- the school created it itself; the student is notified instead
  end if;
  select coalesce(nullif(trim(coalesce(first_name,'') || ' ' || coalesce(last_name,'')), ''), email)
    into sname from public.profiles where id = new.student_id;
  insert into public.notifications (user_id, title, body, type, data)
  select p.id,
         case when p.locale::text = 'en'
           then case when new.status = 'confirmed' then 'New booking' else 'New appointment request' end
           else case when new.status = 'confirmed' then 'Neue Terminbuchung' else 'Neue Terminanfrage' end
         end,
         case when p.locale::text = 'en'
           then coalesce(sname, 'A student')
             || case when new.status = 'confirmed' then ' booked “' else ' requested “' end
             || case when new.title = 'Fahrstunde' then 'Driving lesson' else new.title end || '” on '
             || to_char(new.starts_at at time zone 'Europe/Berlin', 'DD Mon YYYY "at" HH24:MI') || '.'
           else coalesce(sname, 'Ein Fahrschüler') || ' hat „' || new.title || '“ am '
             || to_char(new.starts_at at time zone 'Europe/Berlin', 'DD.MM.YYYY "um" HH24:MI')
             || case when new.status = 'confirmed' then ' gebucht.' else ' angefragt.' end
         end,
         'schedule',
         jsonb_build_object('type', 'schedule', 'appointment_id', new.id)
  from public.profiles p
  where p.role = 'admin' and p.is_active;
  return new;
end $$;

create or replace function public.notify_admins_cancelled_appointment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare sname text;
begin
  if old.status is distinct from 'cancelled' and new.status = 'cancelled' and not public.is_admin() then
    select coalesce(nullif(trim(coalesce(first_name,'') || ' ' || coalesce(last_name,'')), ''), email)
      into sname from public.profiles where id = new.student_id;
    insert into public.notifications (user_id, title, body, type, data)
    select p.id,
           case when p.locale::text = 'en' then 'Appointment cancelled' else 'Termin abgesagt' end,
           case when p.locale::text = 'en'
             then coalesce(sname, 'A student') || ' cancelled “'
               || case when new.title = 'Fahrstunde' then 'Driving lesson' else new.title end || '” on '
               || to_char(new.starts_at at time zone 'Europe/Berlin', 'DD Mon YYYY "at" HH24:MI') || '.'
             else coalesce(sname, 'Ein Fahrschüler') || ' hat „' || new.title || '“ am '
               || to_char(new.starts_at at time zone 'Europe/Berlin', 'DD.MM.YYYY "um" HH24:MI') || ' abgesagt.'
           end,
           'schedule',
           jsonb_build_object('type', 'schedule', 'appointment_id', new.id)
    from public.profiles p
    where p.role = 'admin' and p.is_active;
  end if;
  return new;
end $$;

revoke execute on function public.notify_admins_new_appointment() from public, anon, authenticated;
revoke execute on function public.notify_admins_cancelled_appointment() from public, anon, authenticated;
