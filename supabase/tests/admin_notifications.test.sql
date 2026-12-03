begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

insert into auth.users (id) values ('c491170d-6322-4a54-9dde-e1003bd591c6');
insert into public.profiles (id, slug, display_name, custom_location)
values ('c491170d-6322-4a54-9dde-e1003bd591c6', 'notification-test', 'Notification Test', 'Test location');

select is((select count(*) from public.admin_notifications where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6' and event_type = 'profile_created'), 1::bigint, 'one notification on profile creation');
select ok((select read_at is null from public.admin_notifications where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6'), 'new notification is unread');

update public.profiles set status = 'active' where id = 'c491170d-6322-4a54-9dde-e1003bd591c6';
select is((select count(*) from public.admin_notifications where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6'), 1::bigint, 'profile updates do not create notifications');

delete from auth.users where id = 'c491170d-6322-4a54-9dde-e1003bd591c6';
select is((select count(*) from public.admin_notifications where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6'), 2::bigint, 'notifications survive account deletion');
select is((select trainer_name from public.admin_notifications where profile_id = 'c491170d-6322-4a54-9dde-e1003bd591c6' and event_type = 'profile_deleted'), 'Notification Test', 'deletion notice preserves minimal name snapshot');
select ok(not has_table_privilege('anon', 'public.admin_notifications', 'SELECT'), 'anonymous clients cannot read notifications');
select ok(not has_table_privilege('authenticated', 'public.admin_notifications', 'SELECT'), 'trainers cannot read notifications');
select ok(not has_table_privilege('authenticated', 'public.admin_notifications', 'UPDATE'), 'trainers cannot mark notifications read');
select ok(not has_function_privilege('authenticated', 'public.notify_admin_profile_event()', 'EXECUTE'), 'trainers cannot call trigger function directly');

select * from finish();
rollback;
