create table public.admin_notifications (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('profile_created', 'profile_deleted')),
  profile_id uuid not null,
  trainer_name text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

alter table public.admin_notifications enable row level security;
revoke all on public.admin_notifications from public, anon, authenticated;
grant select, insert, update on public.admin_notifications to service_role;
create index admin_notifications_unread_idx on public.admin_notifications (id desc) where read_at is null;

create function public.notify_admin_profile_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      insert into public.admin_notifications (event_type, profile_id, trainer_name)
      values ('profile_created', new.id, new.display_name);
    end if;
    return new;
  end if;
  insert into public.admin_notifications (event_type, profile_id, trainer_name)
  values ('profile_deleted', old.id, old.display_name);
  return old;
end;
$$;

revoke all on function public.notify_admin_profile_event() from public, anon, authenticated;

create trigger profiles_notify_admin
  after insert or delete on public.profiles
  for each row execute function public.notify_admin_profile_event();
