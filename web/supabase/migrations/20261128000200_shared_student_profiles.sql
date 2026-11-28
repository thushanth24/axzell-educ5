begin;

-- Move the existing relation so foreign keys and student IDs stay intact.
alter table math_private.students rename to student_profiles;
alter table math_private.student_profiles set schema public;

revoke all on public.student_profiles from public, anon, authenticated, service_role;

comment on table public.student_profiles is
  'Shared student identity for subject and enrollment data. user_id references Supabase Auth.';

-- Existing RPC definitions still use this path. Both names resolve to the same rows.
create view math_private.students with (security_invoker = true) as
  select user_id, grade, display_name
  from public.student_profiles;

revoke all on math_private.students from public, anon, authenticated, service_role;

commit;
