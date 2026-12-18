-- The school is notified (in-app + push) when a student writes in the chat.
-- One notification per burst: if the student already has an unread message in
-- the thread from the last 5 minutes, the school was told and isn't pinged again.

create or replace function public.notify_admins_chat_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare sname text; preview text;
begin
  if new.from_admin then
    return new;
  end if;
  if exists (
    select 1 from public.chat_messages m
    where m.student_id = new.student_id and not m.from_admin and m.read_at is null
      and m.id <> new.id and m.created_at > new.created_at - interval '5 minutes'
  ) then
    return new;
  end if;
  select coalesce(nullif(trim(coalesce(first_name,'') || ' ' || coalesce(last_name,'')), ''), email)
    into sname from public.profiles where id = new.student_id;
  preview := case when char_length(new.body) > 140 then left(new.body, 140) || '…' else new.body end;
  insert into public.notifications (user_id, title, body, type, data)
  select p.id,
         case when p.locale::text = 'en'
           then 'New message from ' || coalesce(sname, 'a student')
           else 'Neue Nachricht von ' || coalesce(sname, 'einem Fahrschüler')
         end,
         preview,
         'chat',
         jsonb_build_object('type', 'chat', 'student_id', new.student_id, 'route', '/admin/chat/' || new.student_id)
  from public.profiles p
  where p.role = 'admin' and p.is_active;
  return new;
end $$;

revoke execute on function public.notify_admins_chat_message() from public, anon, authenticated;

drop trigger if exists trg_notify_admins_chat on public.chat_messages;
create trigger trg_notify_admins_chat
  after insert on public.chat_messages
  for each row execute function public.notify_admins_chat_message();
