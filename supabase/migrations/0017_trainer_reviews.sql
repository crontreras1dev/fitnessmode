-- 0017: client ratings & testimonials for trainers.
-- Clients review through a public, no-account form reached via a QR code that
-- encodes /rate/{profile_id}. Ratings count immediately; testimonial text only
-- becomes public once the trainer approves it in their dashboard.

create type public.testimonial_status as enum ('none', 'pending', 'approved', 'rejected');

create table public.trainer_reviews (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  testimonial_text text check (char_length(testimonial_text) <= 1000),
  reviewer_name text check (char_length(reviewer_name) <= 80),
  testimonial_status public.testimonial_status not null default 'pending',
  -- Salted hash of the reviewer IP (see hashIp in src/lib/hash-ip.ts); used only
  -- for one-review-per-day dedup, never the raw IP.
  reviewer_hash text not null,
  created_at timestamptz not null default now()
);

create index trainer_reviews_profile_idx on public.trainer_reviews (profile_id, created_at desc);
create index trainer_reviews_dedup_idx
  on public.trainer_reviews (profile_id, reviewer_hash, created_at desc);

alter table public.trainer_reviews enable row level security;

-- Public reads go through trainer_public_reviews (below). Owners read every row;
-- moderation writes go through set_testimonial_status() so only the status
-- column can change.
create policy "Owners read their reviews" on public.trainer_reviews
  for select to authenticated
  using (profile_id = (select auth.uid()));

revoke all on public.trainer_reviews from public, anon, authenticated;
grant select (
  id, profile_id, rating, testimonial_text, reviewer_name, testimonial_status, created_at
) on public.trainer_reviews to authenticated;
grant select, insert, update on public.trainer_reviews to service_role;

-- What the public profile page reads: every rating counts right away, while
-- testimonial_text is null unless the trainer approved it.
create view public.trainer_public_reviews
with (security_invoker = false)
as
  select
    r.id,
    r.profile_id,
    r.rating,
    r.reviewer_name,
    case when r.testimonial_status = 'approved' then r.testimonial_text end as testimonial_text,
    r.created_at
  from public.trainer_reviews r
  join public.profiles p on p.id = r.profile_id
  where p.status = 'active';

grant select on public.trainer_public_reviews to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Ingest: one review per trainer per IP-hash per calendar day.
-- Mirrors record_profile_event(): advisory lock serializes same-IP bursts so
-- the check-then-insert can't race. Returns 'ok' | 'duplicate' | 'inactive'.
-- ---------------------------------------------------------------------------
create or replace function public.submit_trainer_review(
  p_profile_id uuid,
  p_rating smallint,
  p_testimonial text default null,
  p_name text default null,
  p_ip_hash text default ''
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_text text := nullif(left(btrim(coalesce(p_testimonial, '')), 1000), '');
  v_name text := nullif(left(btrim(coalesce(p_name, '')), 80), '');
begin
  if p_rating is null or p_rating not between 1 and 5 then
    return 'invalid';
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = p_profile_id and p.status = 'active'
  ) then
    return 'inactive';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_profile_id::text || p_ip_hash, 1));

  if exists (
    select 1
    from public.trainer_reviews r
    where r.profile_id = p_profile_id
      and r.reviewer_hash = p_ip_hash
      and r.created_at >= current_date
  ) then
    return 'duplicate';
  end if;

  insert into public.trainer_reviews (
    profile_id, rating, testimonial_text, reviewer_name, testimonial_status, reviewer_hash
  ) values (
    p_profile_id,
    p_rating,
    v_text,
    v_name,
    case when v_text is null then 'none'::public.testimonial_status else 'pending'::public.testimonial_status end,
    p_ip_hash
  );

  return 'ok';
end;
$$;

-- Trainer moderation: only testimonial_status may change, and only the owner.
create or replace function public.set_testimonial_status(
  p_review_id bigint,
  p_status public.testimonial_status
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_status not in ('approved', 'rejected') then
    return false;
  end if;

  update public.trainer_reviews r
  set testimonial_status = p_status
  where r.id = p_review_id
    and r.profile_id = (select auth.uid())
    and r.testimonial_text is not null;

  return found;
end;
$$;

revoke execute on function public.submit_trainer_review(uuid, smallint, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_trainer_review(uuid, smallint, text, text, text)
  to service_role;

revoke execute on function public.set_testimonial_status(bigint, public.testimonial_status) from anon;
grant execute on function public.set_testimonial_status(bigint, public.testimonial_status)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Trainer notifications: bell entry for each submitted review.
-- ---------------------------------------------------------------------------
create table public.trainer_notifications (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('review_submitted')),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  review_id bigint not null references public.trainer_reviews (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

alter table public.trainer_notifications enable row level security;

create policy "Owners read their notifications" on public.trainer_notifications
  for select to authenticated
  using (profile_id = (select auth.uid()));

create policy "Owners mark notifications read" on public.trainer_notifications
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

revoke all on public.trainer_notifications from public, anon, authenticated;
grant select on public.trainer_notifications to authenticated;
grant update (read_at) on public.trainer_notifications to authenticated;
grant insert on public.trainer_notifications to service_role;
create index trainer_notifications_unread_idx
  on public.trainer_notifications (profile_id, id desc) where read_at is null;

create function public.notify_trainer_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trainer_notifications (event_type, profile_id, review_id)
  values ('review_submitted', new.profile_id, new.id);
  return new;
end;
$$;

revoke all on function public.notify_trainer_review() from public, anon, authenticated;

create trigger trainer_reviews_notify
  after insert on public.trainer_reviews
  for each row execute function public.notify_trainer_review();
