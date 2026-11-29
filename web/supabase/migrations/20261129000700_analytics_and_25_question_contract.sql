begin;

create table quiz_private.quiz_submission_events (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  grade_id smallint not null references public.grades(id),
  correct_count integer not null check (correct_count >= 0),
  total_count integer not null check (total_count > 0),
  percentage integer not null check (percentage between 0 and 100),
  attempt_key uuid,
  answers_hash text,
  retry_result jsonb,
  submitted_at timestamptz not null default statement_timestamp()
);
alter table quiz_private.quiz_submission_events enable row level security;
create index quiz_submission_events_quiz_idx on quiz_private.quiz_submission_events(quiz_id, submitted_at desc);
create unique index quiz_submission_events_attempt_idx on quiz_private.quiz_submission_events(quiz_id, attempt_key);
create index quiz_submission_events_grade_idx on quiz_private.quiz_submission_events(grade_id);

create table quiz_private.quiz_option_selections (
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  option_id uuid not null references public.question_options(id) on delete cascade,
  selection_count integer not null default 0 check (selection_count >= 0),
  primary key (quiz_id, question_id, option_id)
);
alter table quiz_private.quiz_option_selections enable row level security;

create table quiz_private.question_reports (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  version integer not null default 1,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default statement_timestamp()
);
alter table quiz_private.question_reports enable row level security;
create unique index question_reports_open_reason_idx
  on quiz_private.question_reports (quiz_id, question_id, reason) where resolved_at is null;
create index quiz_option_selections_question_idx on quiz_private.quiz_option_selections(question_id, option_id);
create index quiz_submission_events_retry_retention_idx
  on quiz_private.quiz_submission_events(submitted_at) where attempt_key is not null;

create table quiz_private.quiz_request_buckets (
  scope text not null,
  starts_at timestamptz not null,
  accepted integer not null check (accepted > 0),
  primary key (scope, starts_at)
);
alter table quiz_private.quiz_request_buckets enable row level security;
create index quiz_request_buckets_retention_idx on quiz_private.quiz_request_buckets(starts_at);

create function quiz_private.check_quiz_write_limit(p_scope text, p_window interval, p_max integer)
returns void language plpgsql set search_path = ''
as $$
begin
  insert into quiz_private.quiz_request_buckets as bucket (scope, starts_at, accepted)
  values (p_scope, date_bin(p_window, clock_timestamp(), '2000-01-01 00:00:00+00'::timestamptz), 1)
  on conflict (scope, starts_at) do update set accepted = bucket.accepted + 1
  where bucket.accepted < p_max;
  if not found then
    raise sqlstate 'PT429' using message = 'Quiz activity limit reached. Try again shortly.';
  end if;
end;
$$;

-- Update get_daily_quiz to exclude cancelled quizzes and serve at scheduled/published time.
create or replace function public.get_daily_quiz(p_grade smallint)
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
  where d.grade_id = p_grade
    and d.quiz_date = quiz_private.colombo_date()
    and d.status <> 'cancelled'
    and d.published_at <= statement_timestamp()
    and not quiz_private.quiz_has_replacement_flags(d.id);
$$;

-- Update submit_daily_quiz for dynamic question counts (25 by default, 20 legacy compatible) & aggregate analytics.
create function public.submit_daily_quiz(p_grade smallint, p_quiz_id uuid, p_answers jsonb, p_attempt_key uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_total integer;
  v_result jsonb;
  v_answers_hash text;
  v_prior_hash text;
begin
  perform 1 from public.daily_quizzes d where d.id = p_quiz_id and d.grade_id = p_grade
      and d.quiz_date = quiz_private.colombo_date()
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

create or replace function public.submit_daily_quiz(p_grade smallint, p_quiz_id uuid, p_answers jsonb)
returns jsonb language sql security definer set search_path = ''
as $$
  select public.submit_daily_quiz(p_grade, p_quiz_id, p_answers, null);
$$;

create function public.report_quiz_question(p_quiz_id uuid, p_question_id uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_reason text := nullif(quiz_private.bank_text(p_reason), '');
  v_version integer;
  v_id uuid;
begin
  if v_reason is null or char_length(v_reason) > 500 then
    raise sqlstate '22023' using message = 'Enter a report reason within 500 characters.';
  end if;
  if not exists (
    select 1 from public.daily_quizzes d
    join public.daily_quiz_questions l on l.quiz_id = d.id
    where d.id = p_quiz_id and l.question_id = p_question_id
      and d.published_at <= statement_timestamp() and d.status <> 'cancelled'
      and not quiz_private.quiz_has_replacement_flags(d.id)
  ) then
    raise sqlstate 'P0002' using message = 'Quiz question unavailable.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('report:' || p_quiz_id || ':' || p_question_id, 0));
  select id into v_id from quiz_private.question_reports
  where quiz_id = p_quiz_id and question_id = p_question_id and reason = v_reason and resolved_at is null;
  if found then return v_id; end if;
  perform quiz_private.check_quiz_write_limit('report:' || p_quiz_id || ':' || p_question_id, interval '1 hour', 20);
  select version into v_version from quiz_private.question_versions where question_id = p_question_id;
  insert into quiz_private.question_reports (quiz_id, question_id, version, reason)
  values (p_quiz_id, p_question_id, coalesce(v_version, 1), v_reason)
  on conflict (quiz_id, question_id, reason) where resolved_at is null do update set reason = excluded.reason
  returning id into v_id;
  return v_id;
end;
$$;

create function public.admin_resolve_question_report(p_report_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  update quiz_private.question_reports
  set resolved_at = statement_timestamp(), resolved_by = auth.uid()
  where id = p_report_id and resolved_at is null;
  return p_report_id;
end;
$$;

create function quiz_private.prune_quiz_request_data()
returns void language plpgsql set search_path = ''
as $$
begin
  -- Retain aggregates while removing individual answers embedded in retry receipts.
  update quiz_private.quiz_submission_events
  set attempt_key = null, answers_hash = null, retry_result = null
  where attempt_key is not null and submitted_at < statement_timestamp() - interval '48 hours';
  delete from quiz_private.quiz_request_buckets
  where starts_at < statement_timestamp() - interval '48 hours';
end;
$$;

create function public.admin_quiz_analytics(p_grade smallint default null, p_sample_min integer default 20, p_sort text default 'most_selected')
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_min integer := greatest(1, coalesce(p_sample_min, 20));
begin
  perform admin_private.require_access();
  return jsonb_build_object(
    'submissions', (
      select jsonb_build_object(
        'total_attempts', count(*)::int,
        'average_percentage', round(avg(percentage)::numeric, 1)
      )
      from quiz_private.quiz_submission_events e
      where (p_grade is null or e.grade_id = p_grade)
    ),
    'by_grade', coalesce((
      select jsonb_agg(to_jsonb(bg) order by bg.grade_id)
      from (
        select
          g.id as grade_id,
          count(e.id)::int as attempts,
          round(avg(e.percentage)::numeric, 1) as average_percentage
        from public.grades g
        left join quiz_private.quiz_submission_events e on e.grade_id = g.id
        where (p_grade is null or g.id = p_grade)
        group by g.id
      ) bg
    ), '[]'::jsonb),
    'by_category_topic', coalesce((
      select jsonb_agg(to_jsonb(metrics) order by metrics.grade_id, metrics.category, metrics.topic)
      from (
        select qv.grade_id, c.slug as category, t.slug as topic,
          sum(os.selection_count)::int as selections,
          round(100.0 * coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0)
            / greatest(1, sum(os.selection_count)), 1) as correct_rate
        from quiz_private.quiz_option_selections os
        join quiz_private.question_versions qv on qv.question_id = os.question_id
        join quiz_private.question_categories c on c.id = qv.category_id
        left join quiz_private.question_topics t on t.id = qv.topic_id
        join public.question_solutions s on s.question_id = os.question_id
        where p_grade is null or qv.grade_id = p_grade
        group by qv.grade_id, c.slug, t.slug
      ) metrics
    ), '[]'::jsonb),
    'daily_participation', coalesce((
      select jsonb_agg(to_jsonb(daily) order by daily.quiz_date desc, daily.grade_id)
      from (
        select d.quiz_date, e.grade_id, count(*)::int as attempts, round(avg(e.percentage), 1) as average_percentage
        from public.daily_quizzes d join quiz_private.quiz_submission_events e on e.quiz_id = d.id
        where d.quiz_date >= quiz_private.colombo_date() - 29 and (p_grade is null or e.grade_id = p_grade)
        group by d.quiz_date, e.grade_id
      ) daily
    ), '[]'::jsonb),
    'question_stats', coalesce((
      select jsonb_agg(to_jsonb(qs) order by
        case when p_sort = 'easiest' then qs.correct_rate end desc nulls last,
        case when p_sort = 'hardest' then qs.correct_rate end asc nulls last,
        qs.attempts desc, qs.question_id)
      from (
        select
          qv.bank_id,
          qv.question_id,
          qv.version,
          qv.grade_id,
          qv.difficulty as official_difficulty,
          left(q.body, 140) as text,
          (select count(distinct u.quiz_id)::int from quiz_private.question_quiz_usage u
            where u.question_id = qv.question_id and u.available_from <= statement_timestamp()) as quiz_uses,
          (select jsonb_agg(jsonb_build_object('text', o.body, 'selections', coalesce(counts.total, 0)) order by o.position)
            from public.question_options o
            left join lateral (
              select sum(other.selection_count) as total from quiz_private.quiz_option_selections other
              where other.question_id = qv.question_id and other.option_id = o.id
            ) counts on true
            where o.question_id = qv.question_id) as options,
          sum(os.selection_count)::int as attempts,
          coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0)::int as correct_selections,
          round((coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0) * 100.0
            / greatest(1, sum(os.selection_count)))::numeric, 1) as correct_rate,
          (sum(os.selection_count) >= v_min and (
            (qv.difficulty = 'easy' and (coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0) * 100.0 / sum(os.selection_count)) < 40)
            or (qv.difficulty = 'hard' and (coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0) * 100.0 / sum(os.selection_count)) > 90)
          )) as flag_for_review
        from quiz_private.quiz_option_selections os
        join quiz_private.question_versions qv on qv.question_id = os.question_id
        join public.questions q on q.id = os.question_id
        join public.question_solutions s on s.question_id = os.question_id
        where (p_grade is null or qv.grade_id = p_grade)
        group by qv.bank_id, qv.question_id, qv.version, qv.grade_id, qv.difficulty, q.body
        having p_sort not in ('hardest', 'easiest') or sum(os.selection_count) >= v_min
        order by
          case when p_sort = 'easiest' then round(100.0 * coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0) / sum(os.selection_count), 1) end desc nulls last,
          case when p_sort = 'hardest' then round(100.0 * coalesce(sum(os.selection_count) filter (where os.option_id = s.correct_option_id), 0) / sum(os.selection_count), 1) end asc nulls last,
          attempts desc, qv.question_id
        limit 25
      ) qs
    ), '[]'::jsonb),
    'open_reports', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at desc)
      from (
        select qr.id, qr.quiz_id, qr.question_id, qr.version, qr.reason, qr.created_at, left(q.body, 120) as text
        from quiz_private.question_reports qr
        join public.questions q on q.id = qr.question_id
        join public.daily_quizzes d on d.id = qr.quiz_id
        where qr.resolved_at is null and (p_grade is null or d.grade_id = p_grade)
        order by qr.created_at desc
        limit 25
      ) r
    ), '[]'::jsonb),
    'most_reported', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.reports desc, r.question_id)
      from (
        select qr.question_id, qr.version, left(q.body, 140) as text, count(*)::int as reports
        from quiz_private.question_reports qr
        join public.daily_quizzes d on d.id = qr.quiz_id
        join public.questions q on q.id = qr.question_id
        where p_grade is null or d.grade_id = p_grade
        group by qr.question_id, qr.version, q.body
        order by reports desc, qr.question_id
        limit 10
      ) r
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on quiz_private.quiz_submission_events, quiz_private.quiz_option_selections, quiz_private.question_reports,
  quiz_private.quiz_request_buckets
  from public, anon, authenticated, service_role;
revoke all on function
  public.submit_daily_quiz(smallint, uuid, jsonb, uuid),
  public.admin_resolve_question_report(uuid),
  quiz_private.check_quiz_write_limit(text, interval, integer),
  quiz_private.prune_quiz_request_data(),
  public.report_quiz_question(uuid, uuid, text),
  public.admin_quiz_analytics(smallint, integer, text)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_daily_quiz(smallint, uuid, jsonb, uuid) to anon, authenticated;
grant execute on function public.report_quiz_question(uuid, uuid, text) to anon, authenticated;
grant execute on function public.admin_quiz_analytics(smallint, integer, text) to authenticated;
grant execute on function public.admin_resolve_question_report(uuid) to authenticated;

commit;
