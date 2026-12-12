alter policy "Students can choose their own scholarship grade"
  on public.scholarship_student_grades
  with check (
    (select auth.uid()) = user_id
    and coalesce((select auth.jwt()) ->> 'phone', '') <> ''
  );
