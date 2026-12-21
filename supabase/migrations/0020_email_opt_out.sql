-- Trainers can opt out of announcement (marketing) emails. Lifecycle emails
-- (welcome, status changes, deletion) still send regardless — they are
-- transactional and tied to the trainer's own account actions.
alter table public.profiles
  add column email_opt_out_at timestamptz;
