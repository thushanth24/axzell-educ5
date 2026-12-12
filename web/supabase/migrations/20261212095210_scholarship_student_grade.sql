create table public.scholarship_student_grades (
  user_id uuid primary key references auth.users (id) on delete cascade,
  grade smallint not null check (grade in (4, 5))
);

alter table public.scholarship_student_grades enable row level security;

revoke all on table public.scholarship_student_grades from public, anon, authenticated;
grant select, insert on table public.scholarship_student_grades to authenticated;

create policy "Students can read their own scholarship grade"
  on public.scholarship_student_grades for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can choose their own scholarship grade"
  on public.scholarship_student_grades for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and coalesce((select auth.jwt() ->> 'phone'), '') <> ''
  );
