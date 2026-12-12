begin;

create or replace function public.admin_scholarship_students(p_query text, p_grade smallint, p_offset integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return coalesce((
    select jsonb_agg(to_jsonb(student) order by student.phone, student.id)
    from (
      select u.id, u.phone, s.grade, profile.name
      from auth.users u
      left join public.scholarship_student_grades s on s.user_id = u.id
      left join public.student_profiles legacy on legacy.user_id = u.id
      cross join lateral (
        select coalesce(
          case when jsonb_typeof(u.raw_user_meta_data -> 'student_name') = 'string'
            then nullif(left(btrim(u.raw_user_meta_data ->> 'student_name'), 80), '')
          end,
          nullif(btrim(legacy.display_name), '')
        ) as name
      ) profile
      where u.phone_confirmed_at is not null and u.phone <> ''
        and not exists (select 1 from admin_private.members m where m.user_id = u.id)
        and (p_grade is null or s.grade = p_grade)
        and (coalesce(p_query, '') = '' or strpos(u.phone, ltrim(p_query, '+')) > 0
          or strpos(lower(profile.name), lower(p_query)) > 0)
      order by u.phone, u.id
      limit 26 offset greatest(p_offset, 0)
    ) student
  ), '[]'::jsonb);
end;
$$;

commit;
