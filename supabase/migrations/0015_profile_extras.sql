-- 0015: richer trainer profiles — extra social links, a "first session free"
-- flag, an equipment taxonomy, and a bigger specialty list.

-- ---------------------------------------------------------------------------
-- Profile columns
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column facebook_url text,
  add column youtube_url text,
  add column linkedin_url text,
  add column trial_session boolean not null default false;

-- The profiles column grants from 0001 are column-level, so new columns must be
-- granted explicitly.
grant select (facebook_url, youtube_url, linkedin_url, trial_session)
  on public.profiles to anon, authenticated;
grant insert (facebook_url, youtube_url, linkedin_url, trial_session)
  on public.profiles to authenticated;
grant update (facebook_url, youtube_url, linkedin_url, trial_session)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- New click targets for outbound analytics
-- ---------------------------------------------------------------------------
alter type public.profile_click_target add value 'facebook';
alter type public.profile_click_target add value 'youtube';
alter type public.profile_click_target add value 'linkedin';

-- ---------------------------------------------------------------------------
-- Equipment lookup + join tables
-- ---------------------------------------------------------------------------
create table public.equipment (
  id smallint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  sort_order smallint not null default 0
);

create table public.profile_equipment (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  equipment_id smallint not null references public.equipment (id) on delete cascade,
  primary key (profile_id, equipment_id)
);
create index profile_equipment_equipment_idx on public.profile_equipment (equipment_id);

alter table public.equipment enable row level security;
alter table public.profile_equipment enable row level security;

create policy "Lookup tables are public" on public.equipment
  for select to anon, authenticated using (true);

create policy "Profile taxonomy is public for visible profiles" on public.profile_equipment
  for select to anon, authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id));
create policy "Owners manage profile taxonomy" on public.profile_equipment
  for all to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Taxonomy data (also present in seed.sql for fresh environments; kept here so
-- existing databases get the new terms).
-- ---------------------------------------------------------------------------
insert into public.specialties (slug, name, sort_order) values
  ('functional', 'Functional training', 10),
  ('crossfit', 'CrossFit', 11),
  ('pilates', 'Pilates', 12),
  ('pilates-reformer', 'Pilates Reformer', 13),
  ('yoga', 'Yoga', 14),
  ('barre', 'Barre', 15),
  ('boxing', 'Boxing & kickboxing', 16),
  ('posture', 'Posture & corrective exercise', 17),
  ('nutrition', 'Nutrition coaching', 18),
  ('body-recomposition', 'Body recomposition', 19),
  ('running', 'Running & endurance', 20)
on conflict (slug) do nothing;

insert into public.equipment (slug, name, sort_order) values
  ('trx', 'TRX / suspension trainer', 1),
  ('dumbbells', 'Dumbbells', 2),
  ('kettlebells', 'Kettlebells', 3),
  ('barbell', 'Barbell & plates', 4),
  ('resistance-bands', 'Resistance bands', 5),
  ('fitball', 'Fitball / Swiss ball', 6),
  ('bosu', 'Bosu', 7),
  ('medicine-ball', 'Medicine ball', 8),
  ('foam-roller', 'Foam roller', 9),
  ('battle-ropes', 'Battle ropes', 10),
  ('jump-rope', 'Jump rope', 11),
  ('pull-up-bar', 'Pull-up bar', 12),
  ('plyo-box', 'Plyo box / step', 13),
  ('agility', 'Agility ladder & cones', 14),
  ('weighted-vest', 'Weighted vest & ankle weights', 15),
  ('sled', 'Push sled', 16),
  ('machines', 'Weight machines', 17),
  ('cardio-machines', 'Cardio machines', 18),
  ('yoga-props', 'Yoga mat, blocks & straps', 19),
  ('reformer', 'Pilates Reformer', 20)
on conflict (slug) do nothing;
