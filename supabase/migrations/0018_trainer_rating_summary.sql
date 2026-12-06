-- 0018: per-trainer rating aggregates for listing cards and profile headers.
-- Ratings are public the moment they land, so the summary needs no approval
-- gate — it counts every row in trainer_reviews.
create view public.trainer_rating_summary
with (security_invoker = false)
as
  select
    r.profile_id,
    avg(r.rating)::numeric(3, 2) as rating_avg,
    count(*)::integer as rating_count
  from public.trainer_reviews r
  group by r.profile_id;

grant select on public.trainer_rating_summary to anon, authenticated;
