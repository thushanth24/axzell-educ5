begin;

create schema math_private;
revoke all on schema math_private from public, anon, authenticated, service_role;

create table math_private.students (
  user_id uuid primary key references auth.users(id) on delete cascade,
  grade smallint not null check (grade in (4, 5))
);

create table math_private.sets (
  id text primary key,
  grade smallint not null check (grade in (4, 5)),
  day_number smallint not null check (day_number between 1 and 5),
  exercise_date date,
  unique (grade, day_number),
  unique (grade, exercise_date),
  unique (id, exercise_date),
  check (id = 'G' || grade || '-D' || day_number)
);

create function math_private.valid_choices(choices text[])
returns boolean language sql immutable set search_path = ''
as $$
  select coalesce(array_ndims(choices) = 1 and array_lower(choices, 1) = 1
    and cardinality(choices) = 4 and (
      select count(distinct btrim(choice)) = 4 and bool_and(btrim(choice) <> '')
      from unnest(choices) as choice
    ), false);
$$;

create table math_private.questions (
  id text primary key,
  set_id text not null references math_private.sets(id),
  position smallint not null check (position between 1 and 25),
  prompt text not null check (btrim(prompt) <> ''),
  choices text[] not null check (math_private.valid_choices(choices)),
  correct_option smallint not null check (correct_option between 1 and 4),
  explanation text not null check (btrim(explanation) <> ''),
  topic text not null check (btrim(topic) <> ''),
  source_pages integer[] not null check (cardinality(source_pages) > 0 and 0 < all (source_pages)),
  unique (set_id, position),
  check (id = set_id || '-Q' || lpad(position::text, 2, '0'))
);

create table math_private.attempts (
  student_id uuid not null references math_private.students(user_id) on delete cascade,
  exercise_date date not null,
  set_id text not null,
  answers jsonb not null default '{}',
  revision integer not null default 0 check (revision >= 0),
  submitted_at timestamptz,
  result jsonb,
  primary key (student_id, exercise_date),
  foreign key (set_id, exercise_date) references math_private.sets (id, exercise_date),
  check (jsonb_typeof(answers) = 'object'),
  check ((submitted_at is null) = (result is null))
);

alter table math_private.students enable row level security;
alter table math_private.sets enable row level security;
alter table math_private.questions enable row level security;
alter table math_private.attempts enable row level security;
revoke all on all tables in schema math_private from public, anon, authenticated, service_role;

-- Lock the same set row for edits and publication so that a scheduled version stays stable.
create function math_private.guard_questions()
returns trigger language plpgsql set search_path = '' as $$
declare
  authoring_set text;
  scheduled_date date;
begin
  if tg_op = 'UPDATE' and old.set_id <> new.set_id then
    raise exception 'A question cannot move to another set';
  end if;
  authoring_set := case when tg_op = 'DELETE' then old.set_id else new.set_id end;
  select exercise_date into scheduled_date from math_private.sets
    where id = authoring_set for update;
  if scheduled_date is not null then raise exception 'Scheduled sets are immutable'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger math_question_guard before insert or update or delete on math_private.questions
for each row execute function math_private.guard_questions();

create function math_private.guard_sets()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op <> 'INSERT' and old.exercise_date is not null then
    raise exception 'Scheduled sets are immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.exercise_date is not null and
     (select count(*) from math_private.questions where set_id = new.id) <> 25 then
    raise exception 'A set needs 25 questions before scheduling';
  end if;
  return new;
end;
$$;

create trigger math_set_guard before insert or update or delete on math_private.sets
for each row execute function math_private.guard_sets();

create function math_private.colombo_date()
returns date language sql stable set search_path = ''
as $$ select (statement_timestamp() at time zone 'Asia/Colombo')::date $$;

create function public.math_dashboard()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
  student_grade smallint;
  today date := math_private.colombo_date();
  exercise jsonb;
  history jsonb;
begin
  if student is null then raise sqlstate '42501'; end if;
  select grade into student_grade from math_private.students where user_id = student;

  select jsonb_build_object('id', s.id, 'day', s.day_number, 'date', s.exercise_date,
    'answers', coalesce(a.answers, '{}'), 'revision', coalesce(a.revision, 0),
    'submitted', a.submitted_at is not null,
    'questions', (select jsonb_agg(jsonb_build_object('id', q.id, 'text', q.prompt,
      'options', q.choices) order by q.position) from math_private.questions q where q.set_id = s.id))
  into exercise
  from math_private.sets s left join math_private.attempts a
    on a.student_id = student and a.exercise_date = s.exercise_date and a.set_id = s.id
  where s.grade = student_grade and s.exercise_date = today;

  select coalesce(jsonb_agg(jsonb_build_object('id', a.set_id, 'date', a.exercise_date,
    'day', s.day_number, 'grade', s.grade, 'marks', a.result -> 'marks',
    'correct', a.result -> 'correct', 'incorrect', a.result -> 'incorrect',
    'unanswered', a.result -> 'unanswered') order by a.exercise_date desc), '[]')
  into history
  from math_private.attempts a join math_private.sets s on s.id = a.set_id
  where a.student_id = student and a.submitted_at is not null;

  return jsonb_build_object('grade', student_grade, 'date', today, 'exercise', exercise, 'history', history);
end;
$$;

create function public.math_result(p_set text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select result from math_private.attempts
  where student_id = auth.uid() and set_id = p_set and submitted_at is not null;
$$;

-- Saves apply only the changed answers. Submissions require the revision the student reviewed.
create function math_private.write_attempt(p_set text, p_changes jsonb, p_revision integer, p_submit boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
  s math_private.sets;
  a math_private.attempts;
  marked jsonb;
begin
  if student is null then raise sqlstate '42501'; end if;
  select * into s from math_private.sets where id = p_set and exercise_date is not null;
  if not found then raise sqlstate 'P0002' using message = 'Exercise unavailable'; end if;

  select * into a from math_private.attempts
    where student_id = student and exercise_date = s.exercise_date for update;
  if a.set_id = p_set and a.submitted_at is not null then
    return jsonb_build_object('status', 'submitted', 'result', a.result);
  end if;

  if s.exercise_date <> math_private.colombo_date() or not exists (
    select 1 from math_private.students where user_id = student and grade = s.grade
  ) then raise sqlstate 'P0002' using message = 'Exercise unavailable'; end if;

  if jsonb_typeof(p_changes) is distinct from 'object' or pg_column_size(p_changes) > 4096 or exists (
    select 1 from jsonb_each(p_changes) choice
    where jsonb_typeof(choice.value) <> 'number' or (choice.value #>> '{}') !~ '^[1-4]$'
      or not exists (select 1 from math_private.questions q where q.set_id = p_set and q.id = choice.key)
  ) then raise sqlstate '22023' using message = 'Invalid answers'; end if;

  if a.student_id is null then
    insert into math_private.attempts (student_id, exercise_date, set_id)
    values (student, s.exercise_date, p_set) on conflict do nothing;
    select * into strict a from math_private.attempts
      where student_id = student and exercise_date = s.exercise_date for update;
  end if;
  if a.set_id <> p_set then raise sqlstate 'P0002' using message = 'Another set is assigned'; end if;
  if a.submitted_at is not null then return jsonb_build_object('status', 'submitted', 'result', a.result); end if;

  if p_submit and a.revision is distinct from p_revision then
    return jsonb_build_object('status', 'conflict', 'answers', a.answers, 'revision', a.revision);
  end if;
  if not p_submit then
    if a.answers <> a.answers || p_changes then
      update math_private.attempts set answers = a.answers || p_changes, revision = a.revision + 1
      where student_id = student and exercise_date = s.exercise_date returning * into a;
    end if;
    return jsonb_build_object('status', 'saved', 'answers', a.answers, 'revision', a.revision);
  end if;

  with score as (
    select q.*, (a.answers ->> q.id)::int as selected
    from math_private.questions q where q.set_id = p_set
  )
  select jsonb_build_object(
    'id', s.id, 'day', s.day_number, 'date', s.exercise_date, 'grade', s.grade,
    'marks', 4 * count(*) filter (where selected = correct_option),
    'correct', count(*) filter (where selected = correct_option),
    'incorrect', count(*) filter (where selected <> correct_option),
    'unanswered', count(*) filter (where selected is null),
    'reviews', jsonb_agg(jsonb_build_object('id', id, 'text', prompt, 'options', choices,
      'selected', selected, 'correctOption', correct_option, 'explanation', explanation) order by position)
  ) into marked from score;

  update math_private.attempts set submitted_at = statement_timestamp(), result = marked
  where student_id = student and exercise_date = s.exercise_date;
  return jsonb_build_object('status', 'submitted', 'result', marked);
end;
$$;

create function public.math_save(p_set text, p_changes jsonb)
returns jsonb language sql security definer set search_path = ''
as $$ select math_private.write_attempt(p_set, p_changes, null, false) $$;

create function public.math_submit(p_set text, p_revision integer)
returns jsonb language sql security definer set search_path = ''
as $$ select math_private.write_attempt(p_set, '{}', p_revision, true) $$;

revoke all on all functions in schema math_private from public, anon, authenticated, service_role;
revoke all on function public.math_dashboard(), public.math_result(text), public.math_save(text, jsonb),
  public.math_submit(text, integer) from public, anon, authenticated, service_role;
grant execute on function public.math_dashboard(), public.math_result(text), public.math_save(text, jsonb),
  public.math_submit(text, integer) to authenticated;

commit;
