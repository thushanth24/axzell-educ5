begin;

-- Archive access follows the student's registered scholarship grade.
create or replace function quiz_private.student_can_access_quiz_archive(p_grade smallint)
returns boolean language sql stable set search_path = ''
as $$
  select exists (
    select 1
    from public.scholarship_student_grades g
    join auth.users u on u.id = g.user_id
    where g.user_id = auth.uid()
      and g.grade = p_grade
      and u.phone <> ''
      and u.phone_confirmed_at is not null
  );
$$;

revoke all on function quiz_private.student_can_access_quiz_archive(smallint) from public, anon, authenticated;

create or replace function public.list_past_quizzes(p_grade smallint, p_before_date date default null)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', d.id,
    'grade', d.grade_id,
    'quizDate', d.quiz_date,
    'questionCount', (select count(*)::integer from public.daily_quiz_questions q where q.quiz_id = d.id)
  ) order by d.quiz_date desc, d.id), '[]'::jsonb)
  from (
    select d.id, d.grade_id, d.quiz_date
    from public.daily_quizzes d
    where quiz_private.student_can_access_quiz_archive(p_grade)
      and d.grade_id = p_grade
      and d.quiz_date < least(coalesce(p_before_date, quiz_private.colombo_date()), quiz_private.colombo_date())
      and d.status <> 'cancelled'
      and d.published_at <= statement_timestamp()
      and not quiz_private.quiz_has_replacement_flags(d.id)
    order by d.quiz_date desc, d.id
    limit 21
  ) d;
$$;

create or replace function public.get_past_quiz(p_grade smallint, p_date date)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id, 'grade', d.grade_id, 'quizDate', d.quiz_date, 'demo', false,
    'questions', (
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'text', q.body, 'imageUrl', q.image_url, 'imageAlt', q.image_alt,
        'options', (select jsonb_agg(jsonb_build_object('id', o.id, 'text', o.body) order by o.position)
                    from public.question_options o where o.question_id = q.id)
      ) order by link.position)
      from public.daily_quiz_questions link join public.questions q on q.id = link.question_id
      where link.quiz_id = d.id
    )
  )
  from public.daily_quizzes d
  where quiz_private.student_can_access_quiz_archive(p_grade)
    and d.grade_id = p_grade
    and d.quiz_date = p_date
    and d.quiz_date < quiz_private.colombo_date()
    and d.status <> 'cancelled'
    and d.published_at <= statement_timestamp()
    and not quiz_private.quiz_has_replacement_flags(d.id);
$$;

revoke all on function public.list_past_quizzes(smallint, date) from public, anon, authenticated, service_role;
revoke all on function public.get_past_quiz(smallint, date) from public, anon, authenticated, service_role;
grant execute on function public.list_past_quizzes(smallint, date) to authenticated;
grant execute on function public.get_past_quiz(smallint, date) to authenticated;

-- Keep the existing marking, retry protection and analytics logic. Older quizzes
-- additionally require the authenticated student's registered grade.
create or replace function public.submit_daily_quiz(p_grade smallint, p_quiz_id uuid, p_answers jsonb, p_attempt_key uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_total integer;
  v_result jsonb;
  v_answers_hash text;
  v_prior_hash text;
begin
  perform 1 from public.daily_quizzes d where d.id = p_quiz_id and d.grade_id = p_grade
      and (
        d.quiz_date = quiz_private.colombo_date()
        or (
          d.quiz_date < quiz_private.colombo_date()
          and quiz_private.student_can_access_quiz_archive(p_grade)
        )
      )
      and d.status <> 'cancelled'
      and d.published_at <= statement_timestamp()
      and not quiz_private.quiz_has_replacement_flags(d.id)
    for share;
  if not found then
    raise sqlstate 'P0002' using message = 'Quiz unavailable';
  end if;

  select count(*)::integer into v_total from public.daily_quiz_questions where quiz_id = p_quiz_id;
  if v_total <= 0 then
    raise sqlstate 'P0002' using message = 'Quiz unavailable';
  end if;

  if jsonb_typeof(p_answers) is distinct from 'object' or pg_column_size(p_answers) > 8192 then
    raise sqlstate '22023' using message = 'Invalid answers';
  end if;
  if p_attempt_key is not null then
    v_answers_hash := encode(sha256(convert_to(p_answers::text, 'UTF8')), 'hex');
    perform pg_advisory_xact_lock(hashtextextended(p_quiz_id::text || ':' || p_attempt_key::text, 0));
    select e.answers_hash, e.retry_result into v_prior_hash, v_result
    from quiz_private.quiz_submission_events e where e.quiz_id = p_quiz_id and e.attempt_key = p_attempt_key;
    if found then
      if v_prior_hash <> v_answers_hash then
        raise sqlstate '22023' using message = 'Attempt already submitted with different answers';
      end if;
      return v_result;
    end if;
  end if;
  if (select count(*) from jsonb_object_keys(p_answers)) > v_total or exists (
    select 1 from jsonb_each(p_answers) a
    where jsonb_typeof(a.value) <> 'string' or not exists (
      select 1 from public.daily_quiz_questions q
      join public.question_options o on o.question_id = q.question_id
      where q.quiz_id = p_quiz_id and q.question_id::text = a.key and o.id::text = (a.value #>> '{}')
    )
  ) then
    raise sqlstate '22023' using message = 'Invalid answers';
  end if;

  with marked as (
    select q.position, q.question_id, s.correct_option_id, s.explanation, s.youtube_id, a.selected,
      case when a.selected is null then 'unanswered'
        when a.selected = s.correct_option_id::text then 'correct'
        else 'incorrect' end as status
    from public.daily_quiz_questions q
    join public.question_solutions s on s.question_id = q.question_id
    cross join lateral (select p_answers ->> q.question_id::text as selected) a
    where q.quiz_id = p_quiz_id
  )
  select jsonb_build_object(
    'quizId', p_quiz_id, 'grade', p_grade,
    'correct', count(*) filter (where status = 'correct'),
    'incorrect', count(*) filter (where status = 'incorrect'),
    'unanswered', count(*) filter (where status = 'unanswered'),
    'percentage', round((count(*) filter (where status = 'correct')) * 100.0 / v_total)::integer,
    'reviews', jsonb_agg(jsonb_build_object(
      'questionId', question_id, 'selectedOptionId', selected, 'status', status,
      'correctOptionId', correct_option_id, 'explanation', explanation, 'youtubeId', youtube_id
    ) order by position)
  ) into v_result from marked;

  perform quiz_private.check_quiz_write_limit('submission:' || p_quiz_id, interval '10 seconds', 600);
  insert into quiz_private.quiz_submission_events (quiz_id, grade_id, correct_count, total_count, percentage, attempt_key, answers_hash, retry_result)
  values (p_quiz_id, p_grade, (v_result->>'correct')::integer, v_total, (v_result->>'percentage')::integer,
    p_attempt_key, v_answers_hash, case when p_attempt_key is not null then v_result end);

  insert into quiz_private.quiz_option_selections (quiz_id, question_id, option_id, selection_count)
  select p_quiz_id, a.key::uuid, (a.value #>> '{}')::uuid, 1
  from jsonb_each(p_answers) a
  on conflict (quiz_id, question_id, option_id)
  do update set selection_count = quiz_private.quiz_option_selections.selection_count + 1;

  return v_result;
end;
$$;

commit;
