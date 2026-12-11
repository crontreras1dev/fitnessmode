-- Gifted trainer profiles: the admin pre-builds a profile draft and shares a
-- /claim/<token> link. The draft lives here until the trainer signs in and
-- claims it — profiles.id must reference auth.users, so no real profile row
-- exists before then.
--
-- Same pattern as pending_signups: only the service role touches this table
-- (RLS enabled, no policies, no grants).

create table public.profile_invites (
  token uuid primary key default gen_random_uuid(),
  email text,
  profile jsonb not null default '{}'::jsonb,
  -- Object paths inside the 'avatars' / 'gallery' buckets, under invites/<token>/
  avatar_path text,
  photo_paths text[] not null default '{}',
  tier public.profile_tier not null default 'pro',
  invited_by uuid not null references auth.users (id) on delete cascade,
  claimed_by uuid references auth.users (id) on delete set null,
  claimed_at timestamptz,
  expires_at timestamptz not null default now() + interval '30 days',
  created_at timestamptz not null default now()
);

create index profile_invites_invited_by_idx on public.profile_invites (invited_by, created_at desc);

alter table public.profile_invites enable row level security;

revoke all on public.profile_invites from anon, authenticated;
