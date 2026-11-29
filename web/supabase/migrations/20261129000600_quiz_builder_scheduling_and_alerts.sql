begin;

-- Expand daily_quiz_questions position limit from 20 to 50 to support 25-question default and configurable counts.
alter table public.daily_quiz_questions
  drop constraint if exists daily_quiz_questions_position_check,
  add constraint daily_quiz_questions_position_check check (position between 1 and 50);

alter table public.daily_quizzes
  add column status text not null default 'draft'
    check (status in ('draft', 'ready', 'scheduled', 'published', 'cancelled', 'failed_validation')),
  add column scheduled_for timestamptz,
  add column is_managed boolean not null default false,
  add column config_snapshot jsonb,
  add column validation_error text,
  add column cancelled_at timestamptz,
  add column cancelled_by uuid references auth.users(id) on delete set null,
  add column cancellation_reason text check (char_length(cancellation_reason) <= 500),
  add column updated_at timestamptz not null default statement_timestamp();

alter table public.daily_quizzes disable trigger protect_quiz;
update public.daily_quizzes
set status = case
  when published_at is null then 'draft'
  when published_at > statement_timestamp() or quiz_date > (statement_timestamp() at time zone 'Asia/Colombo')::date then 'scheduled'
  else 'published'
end;
alter table public.daily_quizzes enable trigger protect_quiz;

-- Enforce at most one active (non-cancelled) quiz per grade and Colombo date.
create unique index daily_quizzes_active_grade_date_uidx
  on public.daily_quizzes (grade_id, quiz_date)
  where status <> 'cancelled';

create table quiz_private.question_reservations (
  bank_id uuid primary key references quiz_private.question_bank(id) on delete cascade,
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  grade_id smallint not null references public.grades(id),
  quiz_date date not null,
  reserved_at timestamptz not null default statement_timestamp()
);

alter table quiz_private.question_reservations enable row level security;
create index question_reservations_quiz_idx on quiz_private.question_reservations(quiz_id);

-- Backfill reservations for existing unpublished/future active quizzes.
insert into quiz_private.question_reservations (bank_id, quiz_id, grade_id, quiz_date)
select distinct on (v.bank_id) v.bank_id, d.id, d.grade_id, d.quiz_date
from public.daily_quiz_questions l
join public.daily_quizzes d on d.id = l.quiz_id
join quiz_private.question_versions v on v.question_id = l.question_id
where d.status in ('draft', 'ready', 'scheduled')
order by v.bank_id, d.quiz_date desc
on conflict (bank_id) do nothing;

create table quiz_private.quiz_settings (
  grade_id smallint primary key references public.grades(id),
  question_count integer not null default 25 check (question_count between 5 and 50),
  category_allocations jsonb not null default '{"mathematics": 8, "logical-reasoning": 7, "environment": 5, "tamil-language": 3, "general-knowledge": 2}'::jsonb,
  difficulty_allocations jsonb not null default '{"easy": 10, "medium": 10, "hard": 5}'::jsonb,
  topic_minimums jsonb not null default '{}'::jsonb,
  topic_cap integer not null default 4 check (topic_cap between 1 and 50),
  template_cap integer not null default 3 check (template_cap between 1 and 50),
  template_cooldown_days integer not null default 7 check (template_cooldown_days between 0 and 90),
  allow_reuse boolean not null default false,
  advance_window_days integer not null default 30 check (advance_window_days between 1 and 90),
  publication_time time not null default '00:00:00',
  timezone text not null default 'Asia/Colombo',
  automation_enabled boolean not null default true,
  fallback_policy text not null default 'allow_same_grade_approved' check (fallback_policy in ('strict', 'allow_same_grade_approved')),
  low_stock_threshold integer not null default 1000 check (low_stock_threshold >= 0),
  replenishment_threshold integer not null default 750 check (replenishment_threshold >= 0),
  critical_threshold integer not null default 250 check (critical_threshold >= 0),
  revision integer not null default 1,
  updated_at timestamptz not null default statement_timestamp()
);

insert into quiz_private.quiz_settings (grade_id) values (4), (5);
alter table quiz_private.quiz_settings enable row level security;

create table quiz_private.quiz_correction_audit (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  position smallint not null,
  old_question_id uuid not null,
  new_question_id uuid not null,
  previous_snapshot jsonb,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default statement_timestamp()
);
alter table quiz_private.quiz_correction_audit enable row level security;

create or replace view quiz_private.question_quiz_usage with (security_invoker = true) as
select v.bank_id, v.question_id, d.id as quiz_id, d.grade_id, d.quiz_date, l.position, d.published_at,
  case when d.published_at is not null then
    greatest(d.published_at, d.quiz_date::timestamp at time zone 'Asia/Colombo')
  end as available_from
from public.daily_quiz_questions l
join quiz_private.question_versions v on v.question_id = l.question_id
join public.daily_quizzes d on d.id = l.quiz_id
union all
select v.bank_id, v.question_id, d.id, d.grade_id, d.quiz_date, a.position, d.published_at,
  greatest(d.published_at, d.quiz_date::timestamp at time zone 'Asia/Colombo')
from quiz_private.quiz_correction_audit a
join quiz_private.question_versions v on v.question_id = a.old_question_id
join public.daily_quizzes d on d.id = a.quiz_id;

create table quiz_private.job_runs (
  id uuid primary key default gen_random_uuid(),
  trigger_source text not null check (trigger_source in ('cron', 'manual')),
  actor_id uuid references auth.users(id) on delete set null,
  status text not null check (status in ('completed', 'partial', 'failed', 'skipped_locked')),
  prepared_count integer not null default 0,
  failed_count integer not null default 0,
  details jsonb not null default '[]'::jsonb,
  started_at timestamptz not null default statement_timestamp(),
  finished_at timestamptz
);
alter table quiz_private.job_runs enable row level security;

create table quiz_private.availability_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_key text not null,
  grade_id smallint references public.grades(id),
  category_slug text,
  severity text not null check (severity in ('low', 'replenishment', 'critical', 'manual_content_needed', 'automation_failure')),
  message text not null check (char_length(message) <= 500),
  created_at timestamptz not null default statement_timestamp(),
  resolved_at timestamptz
);
alter table quiz_private.availability_alerts enable row level security;
create unique index availability_alerts_open_uidx
  on quiz_private.availability_alerts(alert_key) where resolved_at is null;

create function quiz_private.similar_quiz_questions(p_left text, p_right text)
returns boolean language sql immutable set search_path = ''
as $$
  select p_left = p_right or (
    regexp_replace(p_left, '[^0-9]+', ' ', 'g') = regexp_replace(p_right, '[^0-9]+', ' ', 'g')
    and extensions.similarity(p_left, p_right) >= 0.85
  );
$$;

create function quiz_private.validate_quiz_for_publication(p_quiz public.daily_quizzes)
returns integer language plpgsql set search_path = ''
as $$
declare
  v_expected_count integer;
  v_config jsonb;
begin
  if exists (
    select 1 from public.daily_quiz_questions q
    join quiz_private.question_versions v on v.question_id = q.question_id
    join quiz_private.question_reservations r on r.bank_id = v.bank_id
    where q.quiz_id = p_quiz.id and r.quiz_id <> p_quiz.id
  ) then
    raise sqlstate '22023' using message = 'A question is reserved for another quiz.';
  end if;
  if not (select allow_reuse from quiz_private.quiz_settings where grade_id = p_quiz.grade_id)
    and exists (
      select 1 from public.daily_quiz_questions q
      join quiz_private.question_versions v on v.question_id = q.question_id
      join quiz_private.question_quiz_usage u on u.bank_id = v.bank_id
      where q.quiz_id = p_quiz.id and u.quiz_id <> p_quiz.id and u.available_from is not null
    ) then
    raise sqlstate '22023' using message = 'A question has already been used in another quiz.';
  end if;
  if p_quiz.is_managed then
    v_config := p_quiz.config_snapshot;
    v_expected_count := coalesce(
      (p_quiz.config_snapshot->>'question_count')::integer,
      (select question_count from quiz_private.quiz_settings where grade_id = p_quiz.grade_id),
      25
    );
    if exists (
      with selected as materialized (
        select l.position, v.topic_id, v.template_id, v.difficulty, c.slug as category,
          v.normalized_hash, quiz_private.normalize_tamil(q.body) as normalized_text
        from public.daily_quiz_questions l join quiz_private.question_versions v on v.question_id = l.question_id
        join public.questions q on q.id = l.question_id
        left join quiz_private.question_categories c on c.id = v.category_id
        where l.quiz_id = p_quiz.id
      )
      select 1 from jsonb_each_text(v_config->'difficulty_allocations') e
      where e.value::integer <> (select count(*) from selected where difficulty = e.key)
      union all
      select 1 from jsonb_each_text(v_config->'category_allocations') e
      where v_config->>'fallback_policy' = 'strict' and not coalesce((v_config->>'used_fallback')::boolean, false)
        and e.value::integer <> (select count(*) from selected where category = e.key)
      union all
      select 1 from jsonb_each_text(v_config->'topic_minimums') e
      where e.value::integer > (select count(*) from selected where topic_id::text = e.key)
      union all
      select 1 from selected where topic_id is not null group by topic_id having count(*) > (v_config->>'topic_cap')::integer
      union all
      select 1 from selected where template_id is not null group by template_id having count(*) > (v_config->>'template_cap')::integer
      union all
      select 1 from selected a join selected b on a.position < b.position
        and (a.normalized_hash = b.normalized_hash or quiz_private.similar_quiz_questions(a.normalized_text, b.normalized_text))
      union all
      select 1 from selected a
      join quiz_private.question_versions previous on previous.template_id = a.template_id
      join quiz_private.question_quiz_usage u on u.question_id = previous.question_id
      where u.grade_id = p_quiz.grade_id and u.quiz_id <> p_quiz.id
        and (v_config->>'template_cooldown_days')::integer > 0
        and abs(u.quiz_date - p_quiz.quiz_date) <= (v_config->>'template_cooldown_days')::integer
    ) then
      raise sqlstate '22023' using message = 'Quiz fails configured allocations, duplicate checks, or template limits.';
    end if;
  else
    v_expected_count := 20;
  end if;
  if (select count(*) from public.daily_quiz_questions where quiz_id = p_quiz.id) <> v_expected_count
    or exists (
      select 1 from public.daily_quiz_questions q
      left join public.question_solutions s on s.question_id = q.question_id
      left join public.question_options correct on correct.question_id = q.question_id and correct.id = s.correct_option_id
      where q.quiz_id = p_quiz.id and (
        correct.id is null or (select count(*) from public.question_options o where o.question_id = q.question_id) <> 4
      )
    ) then
    raise exception 'A published quiz requires % questions with four options and a solution each', v_expected_count;
  end if;
  if quiz_private.quiz_has_replacement_flags(p_quiz.id) then
    raise sqlstate '22023' using message = 'Replace flagged questions before publishing this quiz.';
  end if;
  return v_expected_count;
end;
$$;

create or replace function quiz_private.guard_quiz()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_expected_count integer;
begin
  if tg_op <> 'INSERT' and old.published_at is not null then
    if tg_op = 'UPDATE' and new.published_at is null and new.id = old.id
      and new.grade_id = old.grade_id and new.quiz_date = old.quiz_date
      and (greatest(old.published_at, old.quiz_date::timestamp at time zone 'Asia/Colombo') > clock_timestamp()
        or (not old.is_managed and quiz_private.quiz_has_replacement_flags(old.id))) then
      delete from quiz_private.quiz_question_snapshots where quiz_id = old.id;
      return new;
    end if;
    raise exception 'Published quizzes are immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;

  if new.published_at is not null then
    if tg_op = 'INSERT' then raise exception 'Create a draft before publishing'; end if;
    if new.id <> old.id or new.grade_id <> old.grade_id or new.quiz_date <> old.quiz_date then
      raise exception 'Set quiz identity and date before publishing';
    end if;
    if not pg_try_advisory_xact_lock(92837466, new.grade_id::integer) then
      raise sqlstate '55P03' using message = 'Quiz preparation is active for this grade. Retry publication.';
    end if;
    v_expected_count := quiz_private.validate_quiz_for_publication(new);
    if quiz_private.snapshot_quiz_questions(new.id) <> v_expected_count then
      raise sqlstate '22023' using message = 'Publishing requires approved question versions.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function quiz_private.guard_quiz_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if current_setting('quiz.exceptional_correction', true) = 'on' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if (tg_op <> 'INSERT' and exists (select 1 from public.daily_quizzes q where q.id = old.quiz_id and q.published_at is not null))
    or (tg_op <> 'DELETE' and exists (select 1 from public.daily_quizzes q where q.id = new.quiz_id and q.published_at is not null)) then
    raise exception 'Published quiz membership is immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create function public.admin_quiz_settings()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return (
    select coalesce(jsonb_agg(to_jsonb(s) order by s.grade_id), '[]'::jsonb)
    from quiz_private.quiz_settings s
  );
end;
$$;

create function quiz_private.quiz_publication_at(p_date date, p_time time, p_timezone text)
returns timestamptz language sql stable set search_path = ''
as $$
  with quiz_day as (
    select p_date::timestamp at time zone 'Asia/Colombo' as starts_at
  ), publication as (
    select starts_at, ((starts_at at time zone p_timezone)::date + p_time) as local_time
    from quiz_day
  )
  select least(
    (case when local_time at time zone p_timezone < starts_at then local_time + interval '1 day' else local_time end) at time zone p_timezone,
    starts_at + interval '24 hours' - interval '1 microsecond'
  )
  from publication;
$$;

create function public.admin_save_quiz_settings(
  p_grade smallint,
  p_question_count integer,
  p_category_allocations jsonb,
  p_difficulty_allocations jsonb,
  p_topic_cap integer,
  p_template_cap integer,
  p_template_cooldown_days integer,
  p_allow_reuse boolean,
  p_advance_window_days integer,
  p_publication_time time,
  p_automation_enabled boolean,
  p_fallback_policy text,
  p_low_stock integer,
  p_replenishment integer,
  p_critical integer,
  p_topic_minimums jsonb default '{}'::jsonb,
  p_timezone text default 'Asia/Colombo'
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_cat_sum integer;
  v_diff_sum integer;
  v_saved quiz_private.quiz_settings%rowtype;
begin
  perform admin_private.require_access();
  if p_grade not in (4, 5) or p_question_count not between 5 and 50 then
    raise sqlstate '22023' using message = 'Choose Grade 4 or 5 and a question count between 5 and 50.';
  end if;
  if p_timezone is null or not exists (select 1 from pg_timezone_names where name = p_timezone) then
    raise sqlstate '22023' using message = 'Enter a recognized publication time zone, such as Asia/Colombo.';
  end if;

  if jsonb_typeof(p_category_allocations) is distinct from 'object'
    or jsonb_typeof(p_difficulty_allocations) is distinct from 'object'
    or exists (
      select 1 from jsonb_each_text(p_category_allocations) e
      where e.value is null or e.value !~ '^[0-9]{1,2}$'
        or not exists (select 1 from quiz_private.question_categories c where c.slug = e.key)
    ) or exists (
      select 1 from jsonb_each_text(p_difficulty_allocations) e
      where e.value is null or e.value !~ '^[0-9]{1,2}$' or e.key not in ('easy', 'medium', 'hard')
    ) then
    raise sqlstate '22023' using message = 'Allocations must use known categories and difficulties with nonnegative integer counts.';
  end if;

  select coalesce(sum((value)::integer), 0) into v_cat_sum from jsonb_each_text(p_category_allocations);
  if v_cat_sum <> p_question_count then
    raise sqlstate '22023' using message = format('Category allocations (%s) must equal question count (%s).', v_cat_sum, p_question_count);
  end if;

  select coalesce(sum((value)::integer), 0) into v_diff_sum from jsonb_each_text(p_difficulty_allocations);
  if v_diff_sum <> p_question_count then
    raise sqlstate '22023' using message = format('Difficulty allocations (%s) must equal question count (%s).', v_diff_sum, p_question_count);
  end if;
  if jsonb_typeof(p_topic_minimums) is distinct from 'object'
    or exists (
      select 1 from jsonb_each_text(p_topic_minimums) e
      where e.value is null or e.value !~ '^[0-9]{1,2}$'
        or not exists (
          select 1 from quiz_private.question_topics t join quiz_private.question_categories c on c.id = t.category_id
          where c.active and t.active and p_grade = any(t.grades) and t.id::text = e.key
        )
    ) then
    raise sqlstate '22023' using message = 'Topic minimums must use active topics and nonnegative integer counts.';
  end if;
  if (select coalesce(sum(e.value::integer), 0) from jsonb_each_text(p_topic_minimums) e) > p_question_count
    or exists (select 1 from jsonb_each_text(p_topic_minimums) e where e.value::integer > p_topic_cap)
    or (p_fallback_policy = 'strict' and exists (
      select 1 from jsonb_each_text(p_topic_minimums) e
      join quiz_private.question_topics t on t.id::text = e.key
      join quiz_private.question_categories c on c.id = t.category_id
      group by c.slug
      having sum(e.value::integer) > coalesce((p_category_allocations->>c.slug)::integer, 0)
    )) then
    raise sqlstate '22023' using message = 'Topic minimums cannot exceed the topic cap or total quiz size.';
  end if;

  if not (p_critical <= p_replenishment and p_replenishment <= p_low_stock) then
    raise sqlstate '22023' using message = 'Thresholds must satisfy critical <= replenishment <= low stock.';
  end if;

  update quiz_private.quiz_settings set
    question_count = p_question_count,
    category_allocations = p_category_allocations,
    difficulty_allocations = p_difficulty_allocations,
    topic_minimums = p_topic_minimums,
    topic_cap = p_topic_cap,
    template_cap = p_template_cap,
    template_cooldown_days = p_template_cooldown_days,
    allow_reuse = p_allow_reuse,
    advance_window_days = p_advance_window_days,
    publication_time = p_publication_time,
    timezone = p_timezone,
    automation_enabled = p_automation_enabled,
    fallback_policy = p_fallback_policy,
    low_stock_threshold = p_low_stock,
    replenishment_threshold = p_replenishment,
    critical_threshold = p_critical,
    revision = revision + 1,
    updated_at = clock_timestamp()
  where grade_id = p_grade
  returning * into v_saved;

  return to_jsonb(v_saved);
end;
$$;

create function quiz_private.build_quiz(
  p_grade smallint, p_quiz_date date, p_allow_fallback boolean, p_schedule boolean
)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  v_settings quiz_private.quiz_settings%rowtype;
  v_quiz public.daily_quizzes%rowtype;
  v_selected_question_ids uuid[] := '{}'::uuid[];
  v_selected_bank_ids uuid[] := '{}'::uuid[];
  v_selected_hashes text[] := '{}'::text[];
  v_pick record;
  v_selected_topics uuid[];
  v_selected_templates text[];
  v_selected_bodies text[];
  v_categories jsonb;
  v_difficulties jsonb;
  v_topics jsonb;
  v_topics_needed integer;
  v_topic_need integer;
  v_pass integer;
  v_fallback integer;
  v_used_fallback boolean;
  v_shortages jsonb := '[]'::jsonb;
  v_pos integer := 0;
  v_scheduled_at timestamptz;
begin
  if p_grade is null or p_grade not in (4, 5) or p_quiz_date is null or p_quiz_date < quiz_private.colombo_date() then
    raise sqlstate '22023' using message = 'Choose Grade 4 or 5 and a current or future Colombo quiz date.';
  end if;

  perform pg_advisory_xact_lock(92837466, p_grade::integer);
  select * into v_settings from quiz_private.quiz_settings where grade_id = p_grade;

  select * into v_quiz from public.daily_quizzes
  where grade_id = p_grade and quiz_date = p_quiz_date and status <> 'cancelled'
  for update;

  if found and v_quiz.published_at is not null then
    raise sqlstate '22023' using message = 'This quiz is already published and immutable.';
  end if;

  -- Try different deterministic orders so a cross-category/difficulty choice
  -- in one pass can be recovered in another without relaxing safety rules.
  for v_pass in 0..3 loop
    v_selected_question_ids := '{}';
    v_selected_bank_ids := '{}';
    v_selected_hashes := '{}';
    v_selected_topics := '{}';
    v_selected_templates := '{}';
    v_selected_bodies := '{}';
    v_categories := v_settings.category_allocations;
    v_difficulties := v_settings.difficulty_allocations;
    v_topics := v_settings.topic_minimums;
    select coalesce(sum(value::integer), 0) into v_topics_needed from jsonb_each_text(v_topics);
    v_used_fallback := false;
    for v_fallback in 0..(case when v_pass = 3 and
      (p_allow_fallback or v_settings.fallback_policy = 'allow_same_grade_approved') then 1 else 0 end) loop
      for v_pick in
        select q.bank_id, q.question_id, q.topic_id, q.template_id, q.normalized_hash,
          q.category_slug, q.difficulty::text, quiz_private.normalize_tamil(q.body) as body
        from quiz_private.current_bank_questions q
        where q.grade_id = p_grade and q.status = 'approved'
          and not exists (
            select 1 from quiz_private.question_reservations r
            where r.bank_id = q.bank_id and r.quiz_id is distinct from v_quiz.id
          )
          and (v_settings.allow_reuse or q.bank_id not in (
            select u.bank_id from quiz_private.question_quiz_usage u
            where u.grade_id = p_grade and u.available_from is not null
          ))
          and (q.template_id is null or v_settings.template_cooldown_days = 0 or q.template_id not in (
            select qv.template_id from quiz_private.question_quiz_usage u
            join quiz_private.question_versions qv on qv.question_id = u.question_id
            where qv.template_id is not null and u.grade_id = p_grade
              and u.quiz_date between p_quiz_date - v_settings.template_cooldown_days
                                  and p_quiz_date + v_settings.template_cooldown_days
              and u.quiz_id is distinct from v_quiz.id
          ))
        order by (coalesce((v_topics->>q.topic_id::text)::integer, 0) > 0) desc,
          count(*) over (partition by q.category_slug, q.difficulty),
          md5(p_quiz_date::text || ':' || v_pass || ':' || q.bank_id), q.bank_id
      loop
        exit when cardinality(v_selected_question_ids) = v_settings.question_count;
        v_topic_need := coalesce((v_topics->>v_pick.topic_id::text)::integer, 0);
        if v_pick.bank_id = any(v_selected_bank_ids)
          or coalesce((v_difficulties->>v_pick.difficulty)::integer, 0) <= 0
          or (v_fallback = 0 and coalesce((v_categories->>v_pick.category_slug)::integer, 0) <= 0)
          or (v_topic_need = 0 and v_settings.question_count - cardinality(v_selected_question_ids) <= v_topics_needed)
          or (v_pick.topic_id is not null and cardinality(array_positions(v_selected_topics, v_pick.topic_id)) >= v_settings.topic_cap)
          or (v_pick.template_id is not null and cardinality(array_positions(v_selected_templates, v_pick.template_id)) >= v_settings.template_cap)
          or coalesce(v_pick.normalized_hash = any(v_selected_hashes), false)
          or exists (
            select 1 from unnest(v_selected_bodies) as prior(body)
            where quiz_private.similar_quiz_questions(prior.body, v_pick.body)
          ) then continue;
        end if;

        v_selected_question_ids := array_append(v_selected_question_ids, v_pick.question_id);
        v_selected_bank_ids := array_append(v_selected_bank_ids, v_pick.bank_id);
        v_selected_hashes := array_append(v_selected_hashes, v_pick.normalized_hash);
        v_selected_topics := array_append(v_selected_topics, v_pick.topic_id);
        v_selected_templates := array_append(v_selected_templates, v_pick.template_id);
        v_selected_bodies := array_append(v_selected_bodies, v_pick.body);
        if v_topic_need > 0 then
          v_topics := jsonb_set(v_topics, array[v_pick.topic_id::text], to_jsonb(v_topic_need - 1));
          v_topics_needed := v_topics_needed - 1;
        end if;
        if coalesce((v_categories->>v_pick.category_slug)::integer, 0) > 0 then
          v_categories := jsonb_set(v_categories, array[v_pick.category_slug], to_jsonb((v_categories->>v_pick.category_slug)::integer - 1));
        else
          v_used_fallback := true;
        end if;
        v_difficulties := jsonb_set(v_difficulties, array[v_pick.difficulty], to_jsonb((v_difficulties->>v_pick.difficulty)::integer - 1));
      end loop;
      exit when cardinality(v_selected_question_ids) = v_settings.question_count;
    end loop;
    exit when cardinality(v_selected_question_ids) = v_settings.question_count;
  end loop;

  select coalesce(jsonb_agg(item), '[]'::jsonb) into v_shortages
  from (
    select jsonb_build_object('category', key, 'shortfall', value::integer) as item
    from jsonb_each_text(v_categories) where value::integer > 0
    union all
    select jsonb_build_object('difficulty', key, 'shortfall', value::integer)
    from jsonb_each_text(v_difficulties) where value::integer > 0
    union all
    select jsonb_build_object('topic', coalesce(t.slug, e.key), 'shortfall', e.value::integer)
    from jsonb_each_text(v_topics) e left join quiz_private.question_topics t on t.id::text = e.key
    where e.value::integer > 0
  ) as shortages;

  if cardinality(v_selected_question_ids) < v_settings.question_count then
    return jsonb_build_object(
      'ok', false,
      'selected_count', cardinality(v_selected_question_ids),
      'required_count', v_settings.question_count,
      'shortages', v_shortages
    );
  end if;

  v_scheduled_at := quiz_private.quiz_publication_at(p_quiz_date, v_settings.publication_time, v_settings.timezone);

  if v_quiz.id is null then
    insert into public.daily_quizzes (
      grade_id, quiz_date, status, scheduled_for, is_managed, config_snapshot
    ) values (
      p_grade, p_quiz_date, 'ready', v_scheduled_at, true, to_jsonb(v_settings) || jsonb_build_object('used_fallback', v_used_fallback)
    ) returning * into v_quiz;
  else
    delete from quiz_private.question_reservations where quiz_id = v_quiz.id;
    delete from public.daily_quiz_questions where quiz_id = v_quiz.id;
    update public.daily_quizzes set
      status = 'ready', scheduled_for = v_scheduled_at, is_managed = true,
      config_snapshot = to_jsonb(v_settings) || jsonb_build_object('used_fallback', v_used_fallback),
      validation_error = null, updated_at = clock_timestamp()
    where id = v_quiz.id;
  end if;

  for v_pos in 1..cardinality(v_selected_question_ids) loop
    insert into public.daily_quiz_questions (quiz_id, grade_id, question_id, position)
    values (v_quiz.id, p_grade, v_selected_question_ids[v_pos], v_pos);

    insert into quiz_private.question_reservations (bank_id, quiz_id, grade_id, quiz_date)
    values (v_selected_bank_ids[v_pos], v_quiz.id, p_grade, p_quiz_date);
  end loop;

  if p_schedule then
    update public.daily_quizzes set status = 'scheduled', published_at = v_scheduled_at where id = v_quiz.id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'quiz_id', v_quiz.id,
    'selected_count', cardinality(v_selected_question_ids),
    'shortages', v_shortages,
    'used_fallback', v_used_fallback
  );
end;
$$;

create function public.admin_auto_build_quiz(
  p_grade smallint, p_quiz_date date, p_allow_fallback boolean default false
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return quiz_private.build_quiz(p_grade, p_quiz_date, p_allow_fallback, false);
end;
$$;

create function public.admin_save_managed_quiz(
  p_quiz_id uuid, p_grade smallint, p_quiz_date date, p_bank_ids uuid[], p_action text
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_settings quiz_private.quiz_settings%rowtype;
  v_quiz public.daily_quizzes%rowtype;
  v_bank_id uuid;
  v_cur quiz_private.current_bank_questions%rowtype;
  v_qids uuid[] := '{}'::uuid[];
  v_pos integer;
  v_sched_at timestamptz;
  v_pub_at timestamptz := null;
  v_status text;
begin
  perform admin_private.require_access();
  if p_grade is null or p_grade not in (4, 5) or p_quiz_date is null
    or p_action is null or p_action not in ('save_draft', 'mark_ready', 'schedule', 'publish')
    or (p_action <> 'save_draft' and p_quiz_date < quiz_private.colombo_date()) then
    raise sqlstate '22023' using message = 'Invalid quiz save request.';
  end if;

  perform pg_advisory_xact_lock(92837466, p_grade::integer);
  select * into v_settings from quiz_private.quiz_settings where grade_id = p_grade;
  if coalesce(cardinality(p_bank_ids), 0) not between 1 and v_settings.question_count
    or (p_action <> 'save_draft' and cardinality(p_bank_ids) <> v_settings.question_count)
    or (select count(distinct id) from unnest(p_bank_ids) id) <> cardinality(p_bank_ids) then
    raise sqlstate '22023' using message = format('Select exactly %s distinct approved questions.', v_settings.question_count);
  end if;

  if p_quiz_id is not null then
    select * into v_quiz from public.daily_quizzes where id = p_quiz_id and grade_id = p_grade for update;
    if not found then raise sqlstate 'P0002' using message = 'Quiz not found.'; end if;
    if v_quiz.published_at is not null and (
       v_quiz.published_at <= statement_timestamp() or v_quiz.quiz_date <> p_quiz_date
    ) then
      raise sqlstate '22023' using message = 'Published quizzes cannot be edited directly.';
    end if;
  end if;

  foreach v_bank_id in array p_bank_ids loop
    select * into v_cur from quiz_private.current_bank_questions where bank_id = v_bank_id and grade_id = p_grade;
    if not found then raise sqlstate '22023' using message = 'Question does not belong to this grade.'; end if;
    perform quiz_private.assert_version_schedulable(v_cur.question_id);
    if exists (
      select 1 from quiz_private.question_reservations r
      where r.bank_id = v_bank_id and r.quiz_id is distinct from v_quiz.id
    ) or (not v_settings.allow_reuse and exists (
      select 1 from quiz_private.question_quiz_usage u
      where u.bank_id = v_bank_id and u.available_from is not null and u.quiz_id is distinct from v_quiz.id
    )) then
      raise sqlstate '22023' using message = 'A selected question is already reserved or used.';
    end if;
    v_qids := array_append(v_qids, v_cur.question_id);
  end loop;

  v_sched_at := quiz_private.quiz_publication_at(p_quiz_date, v_settings.publication_time, v_settings.timezone);
  if p_action = 'schedule' then
    v_status := 'scheduled';
    v_pub_at := v_sched_at;
  elsif p_action = 'publish' then
    v_status := case when v_sched_at > clock_timestamp() then 'scheduled' else 'published' end;
    v_pub_at := greatest(clock_timestamp(), v_sched_at);
  elsif p_action = 'mark_ready' then
    v_status := 'ready';
  else
    v_status := 'draft';
  end if;

  if v_quiz.id is null then
    insert into public.daily_quizzes (
      grade_id, quiz_date, status, scheduled_for, is_managed, config_snapshot
    ) values (
      p_grade, p_quiz_date, v_status, v_sched_at, true, to_jsonb(v_settings)
    ) returning * into v_quiz;
  else
    if v_quiz.published_at is not null then
      update public.daily_quizzes set published_at = null where id = v_quiz.id;
    end if;
    delete from quiz_private.question_reservations where quiz_id = v_quiz.id;
    delete from public.daily_quiz_questions where quiz_id = v_quiz.id;
    update public.daily_quizzes set
      quiz_date = p_quiz_date, status = v_status, scheduled_for = v_sched_at, is_managed = true,
      config_snapshot = to_jsonb(v_settings), updated_at = clock_timestamp()
    where id = v_quiz.id;
  end if;

  for v_pos in 1..cardinality(v_qids) loop
    insert into public.daily_quiz_questions (quiz_id, grade_id, question_id, position)
    values (v_quiz.id, p_grade, v_qids[v_pos], v_pos);

    if v_status in ('draft', 'ready', 'scheduled') then
      insert into quiz_private.question_reservations (bank_id, quiz_id, grade_id, quiz_date)
      values (p_bank_ids[v_pos], v_quiz.id, p_grade, p_quiz_date);
    end if;
  end loop;

  if v_status in ('ready', 'scheduled', 'published') then
    update quiz_private.quiz_replacement_flags f set resolved_at = statement_timestamp()
    where f.quiz_id = v_quiz.id and f.resolved_at is null and not (f.question_id = any(v_qids));
    if v_status = 'ready' then
      select * into v_quiz from public.daily_quizzes where id = v_quiz.id;
      perform quiz_private.validate_quiz_for_publication(v_quiz);
    else
      update public.daily_quizzes set published_at = v_pub_at where id = v_quiz.id;
    end if;
    if v_status = 'published' then
      delete from quiz_private.question_reservations where quiz_id = v_quiz.id;
    end if;
  end if;

  return jsonb_build_object('quiz_id', v_quiz.id, 'status', v_status, 'published_at', v_pub_at);
end;
$$;

create function public.admin_cancel_quiz(p_quiz_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_quiz public.daily_quizzes%rowtype;
  v_reason text := nullif(quiz_private.bank_text(p_reason), '');
begin
  perform admin_private.require_access();
  if v_reason is null then
    raise sqlstate '22023' using message = 'Enter a reason for cancelling this quiz.';
  end if;
  select * into v_quiz from public.daily_quizzes where id = p_quiz_id for update;
  if not found then raise sqlstate 'P0002' using message = 'Quiz not found.'; end if;
  if v_quiz.status = 'published' or (v_quiz.published_at is not null and v_quiz.published_at <= statement_timestamp()) then
    raise sqlstate '22023' using message = 'Published quizzes cannot be cancelled.';
  end if;

  delete from quiz_private.question_reservations where quiz_id = p_quiz_id;
  update public.daily_quizzes set
    status = 'cancelled', published_at = null, cancelled_at = clock_timestamp(),
    cancelled_by = auth.uid(), cancellation_reason = v_reason, updated_at = clock_timestamp()
  where id = p_quiz_id;

  return jsonb_build_object('quiz_id', p_quiz_id, 'status', 'cancelled');
end;
$$;

create function public.admin_correct_published_quiz(
  p_quiz_id uuid, p_position smallint, p_new_bank_id uuid, p_reason text
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_quiz public.daily_quizzes%rowtype;
  v_old_qid uuid;
  v_previous_snapshot jsonb;
  v_new_cur quiz_private.current_bank_questions%rowtype;
  v_grade smallint;
  v_reason text := nullif(quiz_private.bank_text(p_reason), '');
begin
  perform admin_private.require_access();
  if v_reason is null then
    raise sqlstate '22023' using message = 'Enter an audit reason for this exceptional correction.';
  end if;
  select grade_id into v_grade from public.daily_quizzes where id = p_quiz_id;
  perform pg_advisory_xact_lock(92837466, v_grade::integer);
  select * into v_quiz from public.daily_quizzes where id = p_quiz_id for update;
  if not found or v_quiz.published_at is null
    or greatest(v_quiz.published_at, v_quiz.quiz_date::timestamp at time zone 'Asia/Colombo') > statement_timestamp() then
    raise sqlstate '22023' using message = 'Exceptional correction only applies to published quizzes.';
  end if;
  select question_id into v_old_qid from public.daily_quiz_questions
  where quiz_id = p_quiz_id and position = p_position;
  if not found then raise sqlstate 'P0002' using message = 'Position not found in quiz.'; end if;
  select to_jsonb(s) into v_previous_snapshot
  from quiz_private.quiz_question_snapshots s where s.quiz_id = p_quiz_id and s.position = p_position;

  select * into v_new_cur from quiz_private.current_bank_questions
  where bank_id = p_new_bank_id and grade_id = v_quiz.grade_id;
  if not found then raise sqlstate '22023' using message = 'Replacement question not found for this grade.'; end if;
  perform quiz_private.assert_version_schedulable(v_new_cur.question_id);
  if exists (
    select 1 from quiz_private.question_reservations r where r.bank_id = p_new_bank_id and r.quiz_id <> p_quiz_id
  ) or exists (
    select 1 from quiz_private.question_quiz_usage u where u.bank_id = p_new_bank_id and (
      u.quiz_id = p_quiz_id or (
        u.available_from is not null and not (select allow_reuse from quiz_private.quiz_settings where grade_id = v_grade)
      )
    )
  ) then
    raise sqlstate '22023' using message = 'Replacement question is already reserved or used.';
  end if;

  perform set_config('quiz.exceptional_correction', 'on', true);
  update public.daily_quiz_questions set question_id = v_new_cur.question_id
  where quiz_id = p_quiz_id and position = p_position;
  perform set_config('quiz.exceptional_correction', 'off', true);

  update quiz_private.quiz_question_snapshots set
    bank_id = v_new_cur.bank_id,
    question_id = v_new_cur.question_id,
    version = v_new_cur.version,
    body = v_new_cur.body,
    options = (
      select jsonb_agg(jsonb_build_object('id', o.id, 'position', o.position, 'body', o.body) order by o.position)
      from public.question_options o where o.question_id = v_new_cur.question_id
    ),
    correct_position = (
      select co.position from public.question_solutions s
      join public.question_options co on co.id = s.correct_option_id
      where s.question_id = v_new_cur.question_id
    ),
    correct_option_id = (select correct_option_id from public.question_solutions where question_id = v_new_cur.question_id),
    explanation = (select explanation from public.question_solutions where question_id = v_new_cur.question_id),
    image_url = v_new_cur.image_url,
    image_alt = v_new_cur.image_alt,
    youtube_id = (select youtube_id from public.question_solutions where question_id = v_new_cur.question_id),
    captured_at = clock_timestamp()
  where quiz_id = p_quiz_id and position = p_position;

  insert into quiz_private.quiz_correction_audit (quiz_id, actor_id, position, old_question_id, new_question_id, reason, previous_snapshot)
  values (p_quiz_id, auth.uid(), p_position, v_old_qid, v_new_cur.question_id, v_reason, v_previous_snapshot);

  update quiz_private.quiz_replacement_flags set resolved_at = statement_timestamp()
  where quiz_id = p_quiz_id and question_id = v_old_qid and resolved_at is null;

  return jsonb_build_object('quiz_id', p_quiz_id, 'position', p_position, 'new_question_id', v_new_cur.question_id);
end;
$$;

create function quiz_private.effective_quiz_status(p_quiz public.daily_quizzes)
returns text language sql stable set search_path = ''
as $$
  select case
    when p_quiz.status = 'cancelled' then 'cancelled'
    when quiz_private.quiz_has_replacement_flags(p_quiz.id) then 'failed_validation'
    when greatest(p_quiz.published_at, p_quiz.quiz_date::timestamp at time zone 'Asia/Colombo') <= statement_timestamp() then
      case when p_quiz.published_at is null then p_quiz.status else 'published' end
    when p_quiz.published_at is not null then 'scheduled'
    else p_quiz.status
  end;
$$;

create function public.admin_managed_quiz(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return (
    select jsonb_build_object('id', d.id, 'grade', d.grade_id, 'date', d.quiz_date,
      'is_managed', d.is_managed, 'status', quiz_private.effective_quiz_status(d),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', v.bank_id, 'text', q.body, 'category_name', c.name_ta, 'topic_name', t.name_ta,
          'difficulty', v.difficulty, 'version', v.version
        ) order by l.position)
        from public.daily_quiz_questions l
        join public.questions q on q.id = l.question_id
        join quiz_private.question_versions v on v.question_id = q.id
        left join quiz_private.question_categories c on c.id = v.category_id
        left join quiz_private.question_topics t on t.id = v.topic_id
        where l.quiz_id = d.id
      ), '[]'::jsonb))
    from public.daily_quizzes d where d.id = p_id
  );
end;
$$;

alter function public.admin_save_quiz(uuid, smallint, date, jsonb, text, boolean) set schema quiz_private;
alter function public.admin_save_reviewed_quiz(uuid, smallint, date, uuid[], text, boolean) set schema quiz_private;
alter function public.admin_reopen_scheduled_quiz(uuid) set schema quiz_private;
revoke all on function quiz_private.admin_save_quiz(uuid, smallint, date, jsonb, text, boolean),
  quiz_private.admin_save_reviewed_quiz(uuid, smallint, date, uuid[], text, boolean),
  quiz_private.admin_reopen_scheduled_quiz(uuid)
  from public, anon, authenticated, service_role;

create function quiz_private.require_legacy_quiz(p_id uuid, p_grade smallint)
returns void language plpgsql set search_path = ''
as $$
begin
  perform admin_private.require_access();
  if p_grade in (4, 5) then
    perform pg_advisory_xact_lock(92837466, p_grade::integer);
  end if;
  if exists (select 1 from public.daily_quizzes d where d.id = p_id and d.is_managed) then
    raise sqlstate '22023' using message = 'Open this quiz in Quiz Builder to edit its questions or schedule.';
  end if;
end;
$$;

create function public.admin_save_quiz(p_id uuid, p_grade smallint, p_date date, p_questions jsonb, p_version text, p_publish boolean)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform quiz_private.require_legacy_quiz(p_id, p_grade);
  return quiz_private.admin_save_quiz(p_id, p_grade, p_date, p_questions, p_version, p_publish);
end;
$$;

create function public.admin_save_reviewed_quiz(p_id uuid, p_grade smallint, p_date date, p_versions uuid[], p_version text, p_publish boolean)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform quiz_private.require_legacy_quiz(p_id, p_grade);
  return quiz_private.admin_save_reviewed_quiz(p_id, p_grade, p_date, p_versions, p_version, p_publish);
end;
$$;

create function public.admin_reopen_scheduled_quiz(p_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform quiz_private.require_legacy_quiz(p_id, (select grade_id from public.daily_quizzes where id = p_id));
  return quiz_private.admin_reopen_scheduled_quiz(p_id);
end;
$$;

revoke all on function quiz_private.require_legacy_quiz(uuid, smallint),
  public.admin_save_quiz(uuid, smallint, date, jsonb, text, boolean),
  public.admin_save_reviewed_quiz(uuid, smallint, date, uuid[], text, boolean),
  public.admin_reopen_scheduled_quiz(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_save_quiz(uuid, smallint, date, jsonb, text, boolean),
  public.admin_save_reviewed_quiz(uuid, smallint, date, uuid[], text, boolean),
  public.admin_reopen_scheduled_quiz(uuid)
  to authenticated;

create function public.admin_quiz_calendar(p_month text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_start date;
  v_end date;
begin
  perform admin_private.require_access();
  if p_month !~ '^\d{4}-\d{2}$' then
    raise sqlstate '22023' using message = 'Use YYYY-MM month format.';
  end if;
  v_start := to_date(p_month || '-01', 'YYYY-MM-DD');
  v_end := (v_start + interval '1 month - 1 day')::date;

  return (
    with days as (
      select d::date as quiz_date from generate_series(v_start, v_end, interval '1 day') d
    ), failures as (
      select item->>'date' as date, item->>'grade' as grade, item->'shortages' as shortages
      from (
        select details from quiz_private.job_runs where status <> 'skipped_locked'
        order by started_at desc, id desc limit 1
      ) last_run
      cross join lateral jsonb_array_elements(last_run.details) as detail(item)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'quiz_date', days.quiz_date,
      'grade4', coalesce((
        select jsonb_build_object('id', q.id, 'status', quiz_private.effective_quiz_status(q), 'published_at', q.published_at,
          'count', (select count(*)::int from public.daily_quiz_questions l where l.quiz_id = q.id))
        from public.daily_quizzes q where q.grade_id = 4 and q.quiz_date = days.quiz_date
        order by (q.status = 'cancelled'), q.updated_at desc, q.id
        limit 1
      ), (select jsonb_build_object('status', 'failed_validation', 'shortages', f.shortages)
          from failures f where f.date = days.quiz_date::text and f.grade = '4')),
      'grade5', coalesce((
        select jsonb_build_object('id', q.id, 'status', quiz_private.effective_quiz_status(q), 'published_at', q.published_at,
          'count', (select count(*)::int from public.daily_quiz_questions l where l.quiz_id = q.id))
        from public.daily_quizzes q where q.grade_id = 5 and q.quiz_date = days.quiz_date
        order by (q.status = 'cancelled'), q.updated_at desc, q.id
        limit 1
      ), (select jsonb_build_object('status', 'failed_validation', 'shortages', f.shortages)
          from failures f where f.date = days.quiz_date::text and f.grade = '5'))
    ) order by days.quiz_date), '[]'::jsonb)
    from days
  );
end;
$$;

create function public.admin_published_quizzes(p_grade smallint default null, p_offset integer default 0, p_date date default null)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return (
    select coalesce(jsonb_agg(to_jsonb(q) order by q.quiz_date desc, q.grade_id), '[]'::jsonb)
    from (
      select d.id, d.grade_id, d.quiz_date, quiz_private.effective_quiz_status(d) as status, d.published_at, d.scheduled_for,
        (select count(*)::int from public.daily_quiz_questions l where l.quiz_id = d.id) as question_count,
        (select count(*)::int from quiz_private.quiz_correction_audit a where a.quiz_id = d.id) as correction_count
      from public.daily_quizzes d
      where d.published_at is not null
        and (p_grade is null or d.grade_id = p_grade)
        and (p_date is null or d.quiz_date = p_date)
      order by d.quiz_date desc, d.grade_id
      limit 26 offset p_offset
    ) q
  );
end;
$$;

create function quiz_private.evaluate_availability_alerts()
returns jsonb language plpgsql set search_path = ''
as $$
declare
  v_s quiz_private.quiz_settings%rowtype;
  v_unused integer;
  v_cat record;
  v_cat_unused integer;
  v_can_generate boolean;
  v_key text;
begin

  for v_s in select * from quiz_private.quiz_settings order by grade_id loop
    select count(*)::int into v_unused
    from quiz_private.current_bank_questions q
    where q.grade_id = v_s.grade_id and q.status = 'approved'
      and not exists (select 1 from quiz_private.question_reservations r where r.bank_id = q.bank_id)
      and q.bank_id not in (
        select u.bank_id from quiz_private.question_quiz_usage u where u.grade_id = v_s.grade_id and u.available_from is not null
      );

    v_key := format('grade-%s-stock', v_s.grade_id);
    if v_unused < v_s.critical_threshold then
      insert into quiz_private.availability_alerts (alert_key, grade_id, severity, message)
      values (v_key, v_s.grade_id, 'critical', format('Grade %s unused approved stock is critically low (%s < %s).', v_s.grade_id, v_unused, v_s.critical_threshold))
      on conflict (alert_key) where resolved_at is null do update set severity = excluded.severity, message = excluded.message;
    elsif v_unused < v_s.replenishment_threshold then
      insert into quiz_private.availability_alerts (alert_key, grade_id, severity, message)
      values (v_key, v_s.grade_id, 'replenishment', format('Grade %s unused approved stock needs replenishment (%s < %s).', v_s.grade_id, v_unused, v_s.replenishment_threshold))
      on conflict (alert_key) where resolved_at is null do update set severity = excluded.severity, message = excluded.message;
    elsif v_unused < v_s.low_stock_threshold then
      insert into quiz_private.availability_alerts (alert_key, grade_id, severity, message)
      values (v_key, v_s.grade_id, 'low', format('Grade %s unused approved stock is low (%s < %s).', v_s.grade_id, v_unused, v_s.low_stock_threshold))
      on conflict (alert_key) where resolved_at is null do update set severity = excluded.severity, message = excluded.message;
    else
      update quiz_private.availability_alerts set resolved_at = clock_timestamp()
      where alert_key = v_key and resolved_at is null;
    end if;

    for v_cat in select key as category_slug, (value)::integer as quota from jsonb_each_text(v_s.category_allocations) loop
      select count(*)::int into v_cat_unused
      from quiz_private.current_bank_questions q
      where q.grade_id = v_s.grade_id and q.status = 'approved' and q.category_slug = v_cat.category_slug
        and not exists (select 1 from quiz_private.question_reservations r where r.bank_id = q.bank_id)
        and q.bank_id not in (
          select u.bank_id from quiz_private.question_quiz_usage u where u.grade_id = v_s.grade_id and u.available_from is not null
        );
      v_key := format('grade-%s-cat-%s', v_s.grade_id, v_cat.category_slug);
      if v_cat_unused < (v_cat.quota * 7) then
        select exists (
          select 1 from quiz_private.question_templates t
          where t.category_slug = v_cat.category_slug and v_s.grade_id = any(t.grades)
            and t.enabled and t.approval_status = 'approved'
        ) into v_can_generate;
        insert into quiz_private.availability_alerts (alert_key, grade_id, category_slug, severity, message)
        values (v_key, v_s.grade_id, v_cat.category_slug,
          case when v_can_generate then 'replenishment' else 'manual_content_needed' end,
          format('Grade %s category %s has %s unused approved questions (< 7 days coverage). %s',
            v_s.grade_id, v_cat.category_slug, v_cat_unused,
            case when v_can_generate then 'Approved templates are available to generate questions for review.' else 'Import or author content.' end))
        on conflict (alert_key) where resolved_at is null do update set severity = excluded.severity, message = excluded.message;
      else
        update quiz_private.availability_alerts set resolved_at = clock_timestamp()
        where alert_key = v_key and resolved_at is null;
      end if;
    end loop;
  end loop;

  return (
    select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc), '[]'::jsonb)
    from quiz_private.availability_alerts a where a.resolved_at is null
  );
end;
$$;

create function public.admin_evaluate_availability_alerts()
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return quiz_private.evaluate_availability_alerts();
end;
$$;

create function public.admin_save_replenishment(
  p_grade smallint, p_category text, p_difficulty text, p_seed text, p_rows jsonb
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_key text := format('replenishment:%s:%s:%s', quiz_private.colombo_date(), p_grade, p_category);
  v_max integer;
begin
  perform admin_private.require_access();
  perform pg_advisory_xact_lock(hashtextextended(v_key, 0));
  update quiz_private.authoring_lock set id = id where id = 1;
  select least(20, max_batch_size) into v_max from quiz_private.generation_settings where id = 1;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and v_max then
    raise sqlstate '22023' using message = 'Replenishment batch is empty or exceeds the limit.';
  end if;
  if exists (select 1 from quiz_private.generation_batches where idempotency_key = v_key) then
    raise sqlstate '22023' using message = 'This grade and category already had a replenishment batch today.';
  end if;
  perform quiz_private.evaluate_availability_alerts();
  if not exists (
    select 1 from quiz_private.availability_alerts where grade_id = p_grade and category_slug = p_category and resolved_at is null
  ) or not exists (
    select 1 from quiz_private.availability_alerts where grade_id = p_grade and category_slug is null
      and severity in ('replenishment', 'critical') and resolved_at is null
  ) then
    raise sqlstate '22023' using message = 'This category has no active shortage below the grade replenishment threshold.';
  end if;
  perform 1 from quiz_private.question_templates t
  where exists (
    select 1 from jsonb_array_elements(p_rows) row
    where t.template_id = row->>'template_id' and t.version = (row->>'template_version')::integer
  ) for share;
  if exists (
    select 1 from jsonb_array_elements(p_rows) row
    where not exists (
      select 1 from quiz_private.question_templates t
      where t.template_id = row->>'template_id' and t.version = (row->>'template_version')::integer
        and t.enabled and t.approval_status = 'approved' and t.category_slug = p_category
        and p_grade = any(t.grades) and p_difficulty = any(t.difficulties)
    )
  ) then
    raise sqlstate '22023' using message = 'Replenishment requires approved, enabled templates in the shortage category.';
  end if;
  return public.admin_save_generated_batch(
    v_key, null, null, p_grade, p_difficulty, p_seed, jsonb_array_length(p_rows), false, p_rows
  );
end;
$$;

create function public.admin_resolve_alert(p_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  update quiz_private.availability_alerts set resolved_at = clock_timestamp()
  where id = p_id and resolved_at is null;
  return p_id;
end;
$$;

create function public.admin_availability_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_today date := (statement_timestamp() at time zone 'Asia/Colombo')::date;
begin
  perform admin_private.require_access();
  return jsonb_build_object(
    'grades', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'grade_id', s.grade_id,
        'total', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id),
        'draft', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id and q.status = 'draft'),
        'pending_review', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id and q.status = 'pending_review'),
        'approved', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id and q.status = 'approved'),
        'rejected', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id and q.status = 'rejected'),
        'archived', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id and q.status = 'archived'),
        'reserved', (select count(*)::int from quiz_private.question_reservations r where r.grade_id = s.grade_id),
        'published_usage', (
          select count(distinct u.bank_id)::int from quiz_private.question_quiz_usage u
          where u.grade_id = s.grade_id and u.available_from <= statement_timestamp()
        ),
        'by_difficulty', (
          select coalesce(jsonb_object_agg(difficulty, approved), '{}'::jsonb)
          from (
            select q.difficulty, count(*)::int as approved from quiz_private.current_bank_questions q
            where q.grade_id = s.grade_id and q.status = 'approved' and q.difficulty is not null
            group by q.difficulty
          ) counts
        ),
        'unused_approved', (
          select count(*)::int from quiz_private.current_bank_questions q
          where q.grade_id = s.grade_id and q.status = 'approved'
            and not exists (select 1 from quiz_private.question_reservations r where r.bank_id = q.bank_id)
            and q.bank_id not in (
              select u.bank_id from quiz_private.question_quiz_usage u where u.grade_id = s.grade_id and u.available_from is not null
            )
        ),
        'upcoming_days_covered', (
          select count(*)::int from public.daily_quizzes d
          where d.grade_id = s.grade_id and d.quiz_date >= v_today and d.published_at is not null
            and not quiz_private.quiz_has_replacement_flags(d.id)
        ),
        'thresholds', jsonb_build_object(
          'low', s.low_stock_threshold, 'replenishment', s.replenishment_threshold, 'critical', s.critical_threshold
        ),
        'by_category', coalesce((
          select jsonb_agg(jsonb_build_object(
            'category', c.slug, 'name_ta', c.name_ta,
            'approved', (select count(*)::int from quiz_private.current_bank_questions q where q.grade_id = s.grade_id and q.category_id = c.id and q.status = 'approved'),
            'unused_approved', (
              select count(*)::int from quiz_private.current_bank_questions q
              where q.grade_id = s.grade_id and q.category_id = c.id and q.status = 'approved'
                and not exists (select 1 from quiz_private.question_reservations r where r.bank_id = q.bank_id)
                and q.bank_id not in (
                  select u.bank_id from quiz_private.question_quiz_usage u where u.grade_id = s.grade_id and u.available_from is not null
                )
            )
          ) order by c.name_ta)
          from quiz_private.question_categories c where c.active
        ), '[]'::jsonb)
      ) order by s.grade_id), '[]'::jsonb)
      from quiz_private.quiz_settings s
    ),
    'alerts', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.created_at desc)
      from quiz_private.availability_alerts a where a.resolved_at is null
    ), '[]'::jsonb),
    'recent_jobs', coalesce((
      select jsonb_agg(to_jsonb(j) order by j.started_at desc)
      from (select * from quiz_private.job_runs order by started_at desc limit 10) j
    ), '[]'::jsonb),
    'recent_batches', coalesce((
      select jsonb_agg(to_jsonb(b) order by b.created_at desc, b.id)
      from (
        select * from (
          select id, 'import' as source, status, created_at, imported_count as saved_count, duplicate_count, error_count
          from quiz_private.import_batches
          union all
          select id, case when idempotency_key like 'replenishment:%' then 'replenishment' else 'generation' end,
            status, created_at, saved_count, duplicate_count, error_count
          from quiz_private.generation_batches
        ) batches order by created_at desc, id limit 10
      ) b
    ), '[]'::jsonb)
  );
end;
$$;

create function quiz_private.run_quiz_automation(p_days integer, p_trigger text)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  v_locked boolean;
  v_run_id uuid;
  v_s quiz_private.quiz_settings%rowtype;
  v_today date := (statement_timestamp() at time zone 'Asia/Colombo')::date;
  v_day integer;
  v_target_date date;
  v_res jsonb;
  v_prepared integer := 0;
  v_failed integer := 0;
  v_details jsonb := '[]'::jsonb;
begin
  v_locked := pg_try_advisory_xact_lock(92837465);
  if not v_locked then
    insert into quiz_private.job_runs (trigger_source, actor_id, status, finished_at)
    values (p_trigger, auth.uid(), 'skipped_locked', clock_timestamp())
    returning id into v_run_id;
    return jsonb_build_object('run_id', v_run_id, 'status', 'skipped_locked');
  end if;

  insert into quiz_private.job_runs (trigger_source, actor_id, status)
  values (p_trigger, auth.uid(), 'completed') returning id into v_run_id;

  delete from quiz_private.question_reservations r using public.daily_quizzes d
  where d.id = r.quiz_id and d.published_at <= statement_timestamp() and d.quiz_date < v_today;

  for v_s in select * from quiz_private.quiz_settings where automation_enabled order by grade_id loop
    perform pg_advisory_xact_lock(92837466, v_s.grade_id::integer);
    for v_day in 0..least(greatest(1, coalesce(p_days, v_s.advance_window_days)), v_s.advance_window_days) - 1 loop
      v_target_date := v_today + v_day;
      if not exists (
        select 1 from public.daily_quizzes d
        where d.grade_id = v_s.grade_id and d.quiz_date = v_target_date
      ) then
        begin
          v_res := quiz_private.build_quiz(v_s.grade_id, v_target_date, false, true);
        exception when others then
          v_res := jsonb_build_object('ok', false, 'shortages', jsonb_build_array(jsonb_build_object('error', sqlerrm)));
        end;
        if (v_res->>'ok')::boolean then
          v_prepared := v_prepared + 1;
        else
          v_failed := v_failed + 1;
          v_details := v_details || jsonb_build_array(jsonb_build_object(
            'grade', v_s.grade_id, 'date', v_target_date, 'shortages', v_res->'shortages'
          ));
        end if;
      end if;
    end loop;
  end loop;

  perform quiz_private.evaluate_availability_alerts();
  if v_failed > 0 then
    insert into quiz_private.availability_alerts (alert_key, severity, message)
    values ('quiz-automation-failed', 'automation_failure', format('Quiz preparation failed for %s grade/date slots. Review the latest automation run.', v_failed))
    on conflict (alert_key) where resolved_at is null do update set message = excluded.message;
  else
    update quiz_private.availability_alerts set resolved_at = clock_timestamp()
    where alert_key = 'quiz-automation-failed' and resolved_at is null;
  end if;

  update quiz_private.job_runs set
    status = case when v_failed = 0 then 'completed' when v_prepared > 0 then 'partial' else 'failed' end,
    prepared_count = v_prepared,
    failed_count = v_failed,
    details = v_details,
    finished_at = clock_timestamp()
  where id = v_run_id;

  return jsonb_build_object('run_id', v_run_id, 'prepared_count', v_prepared, 'failed_count', v_failed, 'details', v_details);
end;
$$;

create function public.admin_run_quiz_automation(p_days integer default 30)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return quiz_private.run_quiz_automation(p_days, 'manual');
end;
$$;

revoke all on function quiz_private.build_quiz(smallint, date, boolean, boolean),
  quiz_private.similar_quiz_questions(text, text),
  quiz_private.validate_quiz_for_publication(public.daily_quizzes),
  quiz_private.quiz_publication_at(date, time, text),
  quiz_private.evaluate_availability_alerts(), quiz_private.run_quiz_automation(integer, text),
  quiz_private.effective_quiz_status(public.daily_quizzes)
  from public, anon, authenticated, service_role;

revoke all on quiz_private.question_reservations, quiz_private.quiz_settings,
  quiz_private.quiz_correction_audit, quiz_private.job_runs, quiz_private.availability_alerts
  from public, anon, authenticated, service_role;
revoke all on function
  public.admin_quiz_settings(),
  public.admin_save_quiz_settings(smallint, integer, jsonb, jsonb, integer, integer, integer, boolean, integer, time, boolean, text, integer, integer, integer, jsonb, text),
  public.admin_auto_build_quiz(smallint, date, boolean),
  public.admin_save_managed_quiz(uuid, smallint, date, uuid[], text),
  public.admin_cancel_quiz(uuid, text),
  public.admin_correct_published_quiz(uuid, smallint, uuid, text),
  public.admin_quiz_calendar(text),
  public.admin_published_quizzes(smallint, integer, date),
  public.admin_managed_quiz(uuid),
  public.admin_evaluate_availability_alerts(),
  public.admin_save_replenishment(smallint, text, text, text, jsonb),
  public.admin_resolve_alert(uuid),
  public.admin_availability_overview(),
  public.admin_run_quiz_automation(integer)
  from public, anon, authenticated, service_role;
grant execute on function
  public.admin_quiz_settings(),
  public.admin_save_quiz_settings(smallint, integer, jsonb, jsonb, integer, integer, integer, boolean, integer, time, boolean, text, integer, integer, integer, jsonb, text),
  public.admin_auto_build_quiz(smallint, date, boolean),
  public.admin_save_managed_quiz(uuid, smallint, date, uuid[], text),
  public.admin_cancel_quiz(uuid, text),
  public.admin_correct_published_quiz(uuid, smallint, uuid, text),
  public.admin_quiz_calendar(text),
  public.admin_published_quizzes(smallint, integer, date),
  public.admin_managed_quiz(uuid),
  public.admin_evaluate_availability_alerts(),
  public.admin_save_replenishment(smallint, text, text, text, jsonb),
  public.admin_resolve_alert(uuid),
  public.admin_availability_overview(),
  public.admin_run_quiz_automation(integer)
  to authenticated;

commit;
