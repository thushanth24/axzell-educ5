begin;

create function public.admin_scholarship_students(p_query text, p_grade smallint, p_offset integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return coalesce((
    select jsonb_agg(to_jsonb(student) order by student.phone, student.id)
    from (
      select u.id, u.phone, s.grade
      from auth.users u
      left join public.scholarship_student_grades s on s.user_id = u.id
      where u.phone_confirmed_at is not null and u.phone <> ''
        and not exists (select 1 from admin_private.members m where m.user_id = u.id)
        and (p_grade is null or s.grade = p_grade)
        and (coalesce(p_query, '') = '' or strpos(u.phone, ltrim(p_query, '+')) > 0)
      order by u.phone, u.id
      limit 26 offset greatest(p_offset, 0)
    ) student
  ), '[]'::jsonb);
end;
$$;

create function public.admin_set_scholarship_grade(p_id uuid, p_grade smallint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  if p_grade is null or p_grade not in (4, 5) then
    raise sqlstate '22023' using message = 'Choose Grade 4 or Grade 5.';
  end if;

  insert into public.scholarship_student_grades (user_id, grade)
  select u.id, p_grade from auth.users u
  where u.id = p_id and u.phone_confirmed_at is not null and u.phone <> ''
    and not exists (select 1 from admin_private.members m where m.user_id = u.id)
  on conflict (user_id) do update set grade = excluded.grade;

  if not found then
    raise sqlstate 'P0002' using message = 'Student account could not be found.';
  end if;
end;
$$;

revoke all on function public.admin_scholarship_students(text, smallint, integer),
  public.admin_set_scholarship_grade(uuid, smallint) from public, anon, authenticated;
grant execute on function public.admin_scholarship_students(text, smallint, integer),
  public.admin_set_scholarship_grade(uuid, smallint) to authenticated;

commit;
