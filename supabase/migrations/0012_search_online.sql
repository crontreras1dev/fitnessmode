-- 'online' sentinel for p_city: matches trainers with no listed city and no
-- free-text custom_location (i.e. genuinely online-only profiles).
create or replace function public.search_profiles(
  p_city text default null,
  p_category text default null,
  p_modality text default null,
  p_specialty text default null,
  p_rate_min integer default null,
  p_rate_max integer default null,
  p_query text default null,
  p_limit integer default 24,
  p_offset integer default 0,
  p_sort text default 'relevance',
  p_session_type text default null
)
returns table (id uuid, total_count bigint)
language sql
stable
set search_path = ''
as $$
  select p.id, count(*) over () as total_count
  from public.profiles p
  left join public.cities c on c.id = p.city_id
  where p.status = 'active'
    and (p_city is null or c.slug = p_city
         or (p_city = 'online' and p.city_id is null and nullif(p.custom_location, '') is null))
    and (p_category is null or exists (
      select 1 from public.profile_categories pc
      join public.categories x on x.id = pc.category_id
      where pc.profile_id = p.id and x.slug = p_category))
    and (p_modality is null or exists (
      select 1 from public.profile_modalities pm
      join public.modalities x on x.id = pm.modality_id
      where pm.profile_id = p.id and x.slug = p_modality))
    and (p_specialty is null or exists (
      select 1 from public.profile_specialties ps
      join public.specialties x on x.id = ps.specialty_id
      where ps.profile_id = p.id and x.slug = p_specialty))
    and (p_session_type is null or exists (
      select 1 from public.profile_session_types pt
      join public.session_types x on x.id = pt.session_type_id
      where pt.profile_id = p.id and x.slug = p_session_type))
    and (p_rate_min is null or coalesce(p.rate_max, p.rate_min) >= p_rate_min)
    and (p_rate_max is null or coalesce(p.rate_min, p.rate_max) <= p_rate_max)
    and (p_query is null or p.search @@ websearch_to_tsquery('simple', p_query))
  order by
    case when p_sort = 'priceAsc' then coalesce(p.rate_min, p.rate_max) end asc nulls last,
    case when p_sort = 'priceDesc' then coalesce(p.rate_max, p.rate_min) end desc nulls last,
    case when p_sort = 'newest' then p.created_at end desc,
    case when p_sort not in ('newest', 'priceAsc', 'priceDesc') then (p.tier = 'pro')::int end desc,
    case when p_sort not in ('newest', 'priceAsc', 'priceDesc') then
      case when p_query is null then 0 else ts_rank(p.search, websearch_to_tsquery('simple', p_query)) end
    end desc,
    p.created_at desc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
$$;
