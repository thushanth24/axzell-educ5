begin;

create schema admin_private;
revoke all on schema admin_private from public, anon, authenticated, service_role;

create table admin_private.members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table admin_private.members enable row level security;
revoke all on admin_private.members from public, anon, authenticated, service_role;

alter table math_private.students add column display_name text
  check (display_name is null or char_length(btrim(display_name)) between 1 and 120);

create function public.admin_has_access()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from admin_private.members where user_id = auth.uid());
$$;

create function admin_private.require_access()
returns void language plpgsql stable set search_path = '' as $$
begin
  if not public.admin_has_access() then
    raise sqlstate '42501' using message = 'Administrator access required.';
  end if;
end;
$$;

create function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return jsonb_build_object(
    'students', (select count(*) from math_private.students),
    'submissions', (select count(*) from math_private.attempts where submitted_at is not null),
    'quizDrafts', (select count(*) from public.daily_quizzes where published_at is null),
    'scheduledMath', (select count(*) from math_private.sets where exercise_date is not null),
    'grades', (select jsonb_agg(jsonb_build_object(
      'grade', g.id,
      'students', (select count(*) from math_private.students where grade = g.id),
      'submissions', (select count(*) from math_private.attempts a
        join math_private.sets s on a.set_id = s.id where s.grade = g.id and a.submitted_at is not null),
      'average', (select round(avg((a.result ->> 'marks')::numeric), 1) from math_private.attempts a
        join math_private.sets s on a.set_id = s.id where s.grade = g.id and a.submitted_at is not null)
    ) order by g.id) from public.grades g)
  );
end;
$$;

create function public.admin_students(p_query text, p_grade smallint, p_offset integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return coalesce((
    select jsonb_agg(to_jsonb(s) order by lower(s.email) nulls last, s.id)
    from (
      select u.id, u.email, st.grade, st.display_name as name
      from math_private.students st join auth.users u on u.id = st.user_id
      where (p_grade is null or st.grade = p_grade)
        and (coalesce(p_query, '') = '' or strpos(lower(coalesce(u.email, '')), lower(p_query)) > 0
          or strpos(lower(coalesce(st.display_name, '')), lower(p_query)) > 0)
      order by lower(u.email) nulls last, u.id limit 26 offset greatest(p_offset, 0)
    ) s
  ), '[]'::jsonb);
end;
$$;

create function public.admin_student(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return (
    select jsonb_build_object('id', u.id, 'email', u.email, 'grade', st.grade, 'name', st.display_name,
      'attempts', coalesce((select jsonb_agg(jsonb_build_object(
        'date', a.exercise_date, 'set', a.set_id, 'grade', s.grade, 'marks', a.result -> 'marks',
        'correct', a.result -> 'correct', 'submittedAt', a.submitted_at
      ) order by a.exercise_date desc)
      from math_private.attempts a join math_private.sets s on a.set_id = s.id where a.student_id = u.id), '[]'::jsonb))
    from math_private.students st join auth.users u on u.id = st.user_id where u.id = p_id
  );
end;
$$;

create function public.admin_save_student(p_id uuid, p_email text, p_grade smallint, p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  target uuid := p_id;
begin
  perform admin_private.require_access();
  if p_grade is null or p_grade not in (4, 5) or p_name is null or char_length(btrim(p_name)) not between 1 and 120 then
    raise sqlstate '22023' using message = 'Enter a student name and choose a grade.';
  end if;
  if p_email is not null then
    select id into target from auth.users
    where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null
      and is_sso_user is not true;
    if target is null then raise sqlstate 'P0002' using message = 'No confirmed account matches this email.'; end if;
  end if;

  if p_email is not null then
    if exists (select 1 from admin_private.members where user_id = target) then
      raise sqlstate '22023' using message = 'An administrator account cannot be enrolled as a student.';
    end if;
    insert into math_private.students (user_id, grade, display_name) values (target, p_grade, btrim(p_name));
  else
    update math_private.students set grade = p_grade, display_name = btrim(p_name) where user_id = target;
    if not found then raise sqlstate 'P0002' using message = 'Student record unavailable.'; end if;
  end if;
  return target;
end;
$$;

create function public.admin_quizzes(p_grade smallint, p_state text, p_offset integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return coalesce((
    select jsonb_agg(to_jsonb(q) order by q.date desc, q.grade, q.id)
    from (
      select d.id, d.grade_id as grade, d.quiz_date as date, d.published_at as "publishedAt",
        (select count(*) from public.daily_quiz_questions where quiz_id = d.id) as count
      from public.daily_quizzes d
      where (p_grade is null or d.grade_id = p_grade)
        and (p_state is null or (p_state = 'draft' and d.published_at is null)
          or (p_state = 'published' and d.published_at is not null))
      order by d.quiz_date desc, d.grade_id, d.id limit 26 offset greatest(p_offset, 0)
    ) q
  ), '[]'::jsonb);
end;
$$;

create function public.admin_quiz(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return (
    select jsonb_build_object('id', d.id, 'grade', d.grade_id, 'date', d.quiz_date, 'publishedAt', d.published_at,
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'position', l.position, 'text', q.body, 'image', q.image_url, 'alt', q.image_alt,
          'options', coalesce((select jsonb_agg(o.body order by o.position) from public.question_options o
            where o.question_id = q.id), '[]'::jsonb),
          'correct', correct.position, 'explanation', s.explanation, 'youtube', s.youtube_id
        ) order by l.position)
        from public.daily_quiz_questions l join public.questions q on q.id = l.question_id
        left join public.question_solutions s on s.question_id = q.id
        left join public.question_options correct on correct.id = s.correct_option_id
        where l.quiz_id = d.id
      ), '[]'::jsonb))
    from public.daily_quizzes d where d.id = p_id
  );
end;
$$;

create function public.admin_save_quiz(p_id uuid, p_grade smallint, p_date date, p_questions jsonb, p_version text, p_publish boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  target uuid := p_id;
  previous jsonb;
  item jsonb;
  pos smallint;
  question uuid;
  option_id uuid;
  correct_id uuid;
  choice integer;
begin
  perform admin_private.require_access();
  if p_date is null or p_grade is null or p_grade not in (4, 5)
    or jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) > 20 then
    raise sqlstate '22023' using message = 'Choose a grade, date, and up to 20 questions.';
  end if;

  update quiz_private.authoring_lock set id = id where id = 1;
  if target is null then
    insert into public.daily_quizzes (grade_id, quiz_date) values (p_grade, p_date) returning id into target;
  else
    previous := public.admin_quiz(target);
    if previous is null or previous ->> 'publishedAt' is not null or (previous ->> 'grade')::smallint <> p_grade then
      raise sqlstate '22023' using message = 'This quiz is unavailable for editing.';
    end if;
    if md5(previous::text) is distinct from p_version then
      raise sqlstate '40001' using message = 'This draft changed. Reload the page before editing.';
    end if;
    update public.daily_quizzes set quiz_date = p_date where id = target;
  end if;

  for item in select value from jsonb_array_elements(p_questions)
  loop
    pos := (item ->> 'position')::smallint;
    if jsonb_typeof(item -> 'options') is distinct from 'array' or jsonb_array_length(item -> 'options') <> 4
      or (item ->> 'correct') is null or (item ->> 'correct')::integer not between 1 and 4 then
      raise sqlstate '22023' using message = 'Each quiz question needs four choices and a correct answer.';
    end if;
    if exists (select 1 from jsonb_array_elements(previous -> 'questions') old_item where old_item = item) then
      continue;
    end if;

    insert into public.questions (grade_id, body, image_url, image_alt)
      values (p_grade, item ->> 'text', item ->> 'image', item ->> 'alt') returning id into question;
    for choice in 1..4 loop
      insert into public.question_options (question_id, position, body)
        values (question, choice, item -> 'options' ->> (choice - 1)) returning id into option_id;
      if choice = (item ->> 'correct')::integer then correct_id := option_id; end if;
    end loop;
    insert into public.question_solutions (question_id, correct_option_id, explanation, youtube_id)
      values (question, correct_id, item ->> 'explanation', item ->> 'youtube');
    insert into public.daily_quiz_questions (quiz_id, grade_id, question_id, position)
      values (target, p_grade, question, pos)
      on conflict (quiz_id, position) do update set question_id = excluded.question_id;
  end loop;
  delete from public.daily_quiz_questions l where l.quiz_id = target and not exists (
    select 1 from jsonb_array_elements(p_questions) q where (q ->> 'position')::smallint = l.position
  );
  if p_publish then
    if p_date < quiz_private.colombo_date() then
      raise sqlstate '22023' using message = 'Choose today or a future Colombo date to publish.';
    end if;
    update public.daily_quizzes set published_at = statement_timestamp() where id = target;
  end if;
  return target;
end;
$$;

create function public.admin_quiz_editor(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare item jsonb;
begin
  item := public.admin_quiz(p_id);
  return item || jsonb_build_object('version', md5(item::text));
end;
$$;

create function public.admin_math_sets()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', s.id, 'grade', s.grade, 'day', s.day_number, 'date', s.exercise_date,
      'count', (select count(*) from math_private.questions where set_id = s.id)) order by s.grade, s.day_number)
    from math_private.sets s
  ), '[]'::jsonb);
end;
$$;

create function public.admin_math_set(p_id text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform admin_private.require_access();
  return (
    select jsonb_build_object('id', s.id, 'grade', s.grade, 'day', s.day_number, 'date', s.exercise_date,
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object('position', q.position, 'text', q.prompt, 'options', q.choices,
          'correct', q.correct_option, 'explanation', q.explanation, 'topic', q.topic, 'pages', q.source_pages)
          order by q.position)
        from math_private.questions q where q.set_id = s.id
      ), '[]'::jsonb))
    from math_private.sets s where s.id = p_id
  );
end;
$$;

create function public.admin_math_editor(p_id text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare item jsonb;
begin
  item := public.admin_math_set(p_id);
  return item || jsonb_build_object('version', md5(item::text));
end;
$$;

create function public.admin_save_math(p_id text, p_questions jsonb, p_version text, p_date date)
returns text language plpgsql security definer set search_path = '' as $$
declare
  previous jsonb;
  item jsonb;
  pos smallint;
begin
  perform admin_private.require_access();
  if p_id is null or p_id !~ '^G[45]-D[1-5]$'
    or jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) > 25 then
    raise sqlstate '22023' using message = 'Choose a mathematics set with up to 25 questions.';
  end if;

  insert into math_private.sets (id, grade, day_number) values (p_id, substring(p_id, 2, 1)::smallint, right(p_id, 1)::smallint)
    on conflict (id) do nothing;
  perform 1 from math_private.sets where id = p_id for update;
  previous := public.admin_math_set(p_id);
  if previous ->> 'date' is not null then
    raise sqlstate '22023' using message = 'This set is already scheduled.';
  end if;
  if md5(previous::text) is distinct from p_version
    and (p_version is not null or jsonb_array_length(previous -> 'questions') > 0) then
    raise sqlstate '40001' using message = 'This draft changed. Reload the page before editing.';
  end if;

  delete from math_private.questions where set_id = p_id;
  for item in select value from jsonb_array_elements(p_questions)
  loop
    pos := (item ->> 'position')::smallint;
    insert into math_private.questions (id, set_id, position, prompt, choices, correct_option, explanation, topic, source_pages)
      values (p_id || '-Q' || lpad(pos::text, 2, '0'), p_id, pos, item ->> 'text',
        array(select jsonb_array_elements_text(item -> 'options')), (item ->> 'correct')::smallint,
        item ->> 'explanation', item ->> 'topic', array(select jsonb_array_elements_text(item -> 'pages')::int));
  end loop;
  if p_date is not null then
    if p_date < math_private.colombo_date() then
      raise sqlstate '22023' using message = 'Choose today or a future Colombo date to schedule.';
    end if;
    update math_private.sets set exercise_date = p_date where id = p_id;
  end if;
  return p_id;
end;
$$;

revoke all on all functions in schema admin_private from public, anon, authenticated, service_role;
revoke all on function public.admin_quiz(uuid), public.admin_math_set(text) from public, anon, authenticated, service_role;
revoke all on function public.admin_has_access(), public.admin_overview(), public.admin_students(text, smallint, integer),
  public.admin_student(uuid), public.admin_save_student(uuid, text, smallint, text),
  public.admin_quizzes(smallint, text, integer), public.admin_quiz_editor(uuid),
  public.admin_save_quiz(uuid, smallint, date, jsonb, text, boolean), public.admin_math_sets(),
  public.admin_math_editor(text), public.admin_save_math(text, jsonb, text, date) from public, anon, authenticated, service_role;

grant execute on function public.admin_has_access(), public.admin_overview(), public.admin_students(text, smallint, integer),
  public.admin_student(uuid), public.admin_save_student(uuid, text, smallint, text),
  public.admin_quizzes(smallint, text, integer), public.admin_quiz_editor(uuid),
  public.admin_save_quiz(uuid, smallint, date, jsonb, text, boolean), public.admin_math_sets(),
  public.admin_math_editor(text), public.admin_save_math(text, jsonb, text, date) to authenticated;

commit;
