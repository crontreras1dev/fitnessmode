begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(13);

insert into auth.users (id) values ('c491170d-6322-4a54-9dde-e1003bd591c6');
insert into public.profiles (id, slug, display_name, custom_location, status)
values ('c491170d-6322-4a54-9dde-e1003bd591c6', 'review-test', 'Review Test', 'Test location', 'active');

-- Ingest
select is(public.submit_trainer_review('c491170d-6322-4a54-9dde-e1003bd591c6', 5, 'Loved it', 'Ana', 'hash-a'), 'ok', 'first review accepted');
select is(public.submit_trainer_review('c491170d-6322-4a54-9dde-e1003bd591c6', 1, null, null, 'hash-a'), 'duplicate', 'same-day repeat from same IP hash is blocked');
select is(public.submit_trainer_review('c491170d-6322-4a54-9dde-e1003bd591c6', 4, null, null, 'hash-b'), 'ok', 'a different reviewer can submit the same day');
select is(public.submit_trainer_review('c491170d-6322-4a54-9dde-e1003bd591c6', 9, null, null, 'hash-c'), 'invalid', 'out-of-range rating rejected');
select is(public.submit_trainer_review('c491170d-6322-4a54-9dde-e1003bd591c6', null, null, null, 'hash-c'), 'invalid', 'missing rating rejected');

select is((select testimonial_status from public.trainer_reviews where reviewer_hash = 'hash-a'), 'pending'::public.testimonial_status, 'testimonial starts pending');
select is((select testimonial_status from public.trainer_reviews where reviewer_hash = 'hash-b'), 'none'::public.testimonial_status, 'rating-only review has no testimonial to moderate');

-- Public view: rating counts immediately, testimonial text hidden until approved
select is((select count(*) from public.trainer_public_reviews where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6'), 2::bigint, 'both ratings visible publicly');
select ok((select testimonial_text is null from public.trainer_public_reviews where id = (select id from public.trainer_reviews where reviewer_hash = 'hash-a')), 'pending testimonial text hidden');

update public.trainer_reviews set testimonial_status = 'approved' where reviewer_hash = 'hash-a';
select is((select testimonial_text from public.trainer_public_reviews where id = (select id from public.trainer_reviews where reviewer_hash = 'hash-a')), 'Loved it', 'approved testimonial becomes public');

-- Notification trigger
select is((select count(*) from public.trainer_notifications where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6' and event_type = 'review_submitted'), 2::bigint, 'one notification per accepted review');

-- Lockdown
select ok(not has_table_privilege('anon', 'public.trainer_reviews', 'SELECT'), 'anonymous clients cannot read raw reviews');
select ok(not has_function_privilege('anon', 'public.submit_trainer_review(uuid, smallint, text, text, text)', 'EXECUTE'), 'anonymous clients cannot call the ingest RPC directly');

select * from finish();
rollback;
