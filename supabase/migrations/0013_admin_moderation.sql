-- Internal note set by the admin when suspending or returning a profile to
-- pending. Not granted to API roles: it is read/written only through the
-- service role by the /admin moderation page.
alter table public.profiles add column moderation_note text;
