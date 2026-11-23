-- 0008 and 0010 changed the search_profiles signature, so `create or replace`
-- created overloads instead of replacing. PostgREST can't disambiguate them
-- and returns an error, which the app swallowed as "0 results". Drop the two
-- stale signatures, keeping only the full 11-arg version from 0010.
drop function public.search_profiles(text, text, text, text, integer, integer, text, integer, integer);
drop function public.search_profiles(text, text, text, text, integer, integer, text, integer, integer, text);
