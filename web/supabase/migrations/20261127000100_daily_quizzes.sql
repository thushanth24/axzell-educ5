begin;

create schema quiz_private;
revoke all on schema quiz_private from public, anon, authenticated;

create table public.grades (
  id smallint primary key check (id in (4, 5)),
  label text not null check (btrim(label) <> '')
);

insert into public.grades (id, label) values (4, 'தரம் 4'), (5, 'தரம் 5');

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  grade_id smallint not null references public.grades (id),
  body text not null check (btrim(body) <> ''),
  image_url text check (image_url ~ '^https://[^[:space:]]+$'),
  image_alt text,
  check ((image_url is null and image_alt is null) or
         (image_url is not null and image_alt is not null and btrim(image_alt) <> '')),
  unique (id, grade_id)
);

create index questions_grade_idx on public.questions (grade_id);

create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  position smallint not null check (position between 1 and 4),
  body text not null check (btrim(body) <> ''),
  unique (question_id, position),
  unique (question_id, id)
);

create unique index question_options_unique_body on public.question_options (question_id, btrim(body));

create table public.question_solutions (
  question_id uuid primary key references public.questions (id) on delete cascade,
  correct_option_id uuid not null,
  explanation text not null check (btrim(explanation) <> ''),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  foreign key (question_id, correct_option_id) references public.question_options (question_id, id)
    deferrable initially deferred
);

create table public.daily_quizzes (
  id uuid primary key default gen_random_uuid(),
  grade_id smallint not null references public.grades (id),
  quiz_date date not null,
  published_at timestamptz,
  unique (id, grade_id)
);

create index daily_quizzes_grade_date_idx on public.daily_quizzes (grade_id, quiz_date);

create unique index daily_quizzes_published_grade_date
  on public.daily_quizzes (grade_id, quiz_date) where published_at is not null;

create table public.daily_quiz_questions (
  quiz_id uuid not null,
  grade_id smallint not null,
  question_id uuid not null,
  position smallint not null check (position between 1 and 20),
  primary key (quiz_id, position),
  unique (quiz_id, question_id),
  foreign key (quiz_id, grade_id) references public.daily_quizzes (id, grade_id) on delete cascade,
  foreign key (question_id, grade_id) references public.questions (id, grade_id)
);

create index daily_quiz_questions_question_idx on public.daily_quiz_questions (question_id, grade_id);

alter table public.grades enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_solutions enable row level security;
alter table public.daily_quizzes enable row level security;
alter table public.daily_quiz_questions enable row level security;

-- With no policies, only privileged editors and the narrowly scoped functions can read these tables.
revoke all on public.grades, public.questions, public.question_options, public.question_solutions,
  public.daily_quizzes, public.daily_quiz_questions from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.grades, public.questions, public.question_options,
  public.question_solutions, public.daily_quizzes, public.daily_quiz_questions to service_role;

-- Serialize publication and authoring across the related tables. Updating a physical row
-- also makes an incompatible repeatable-read editor transaction fail instead of using old data.
create table quiz_private.authoring_lock (id int primary key);
insert into quiz_private.authoring_lock values (1);

create function quiz_private.lock_authoring()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update quiz_private.authoring_lock set id = id where id = 1;
  return null;
end;
$$;

do $$
declare
  relation text;
begin
  foreach relation in array array['daily_quizzes', 'daily_quiz_questions', 'questions', 'question_options', 'question_solutions']
  loop
    execute format('create trigger lock_authoring before insert or update or delete on public.%I
      for each statement execute function quiz_private.lock_authoring()', relation);
  end loop;
end;
$$;

create function quiz_private.guard_quiz()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' and old.published_at is not null then
    raise exception 'Published quizzes are immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;

  if new.published_at is not null then
    if tg_op = 'INSERT' then raise exception 'Create a draft before publishing'; end if;
    if new.id <> old.id or new.grade_id <> old.grade_id or new.quiz_date <> old.quiz_date then
      raise exception 'Set quiz identity and date before publishing';
    end if;
    if (select count(*) from public.daily_quiz_questions where quiz_id = new.id) <> 20
      or exists (
        select 1 from public.daily_quiz_questions q
        left join public.question_solutions s on s.question_id = q.question_id
        left join public.question_options correct on correct.question_id = q.question_id and correct.id = s.correct_option_id
        where q.quiz_id = new.id and (
          correct.id is null or (select count(*) from public.question_options o where o.question_id = q.question_id) <> 4
        )
      ) then
      raise exception 'A published quiz requires 20 questions with four options and a solution each';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_quiz before insert or update or delete on public.daily_quizzes
for each row execute function quiz_private.guard_quiz();

create function quiz_private.guard_quiz_membership()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (tg_op <> 'INSERT' and exists (select 1 from public.daily_quizzes q where q.id = old.quiz_id and q.published_at is not null))
    or (tg_op <> 'DELETE' and exists (select 1 from public.daily_quizzes q where q.id = new.quiz_id and q.published_at is not null)) then
    raise exception 'Published quiz membership is immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger protect_membership before insert or update or delete on public.daily_quiz_questions
for each row execute function quiz_private.guard_quiz_membership();

create function quiz_private.guard_question_content()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_id uuid;
  new_id uuid;
begin
  if tg_table_name = 'questions' then
    if tg_op <> 'INSERT' then old_id := old.id; end if;
    if tg_op <> 'DELETE' then new_id := new.id; end if;
  else
    if tg_op <> 'INSERT' then old_id := old.question_id; end if;
    if tg_op <> 'DELETE' then new_id := new.question_id; end if;
  end if;
  if exists (
    select 1 from public.daily_quiz_questions q
    join public.daily_quizzes d on d.id = q.quiz_id
    where q.question_id in (old_id, new_id) and d.published_at is not null
  ) then
    raise exception 'Content used by a published quiz is immutable';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger protect_question before update or delete on public.questions
for each row execute function quiz_private.guard_question_content();
create trigger protect_options before insert or update or delete on public.question_options
for each row execute function quiz_private.guard_question_content();
create trigger protect_solution before insert or update or delete on public.question_solutions
for each row execute function quiz_private.guard_question_content();

create function quiz_private.colombo_date()
returns date language sql stable set search_path = ''
as $$ select (statement_timestamp() at time zone 'Asia/Colombo')::date $$;

create function public.get_daily_quiz(p_grade smallint)
returns jsonb
language sql stable security definer set search_path = ''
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
  where d.grade_id = p_grade and d.quiz_date = quiz_private.colombo_date() and d.published_at <= statement_timestamp();
$$;

create function public.submit_daily_quiz(p_grade smallint, p_quiz_id uuid, p_answers jsonb)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.daily_quizzes d where d.id = p_quiz_id and d.grade_id = p_grade
      and d.quiz_date = quiz_private.colombo_date() and d.published_at <= statement_timestamp()
  ) then
    raise sqlstate 'P0002' using message = 'Quiz unavailable';
  end if;

  if jsonb_typeof(p_answers) is distinct from 'object' or pg_column_size(p_answers) > 4096 then
    raise sqlstate '22023' using message = 'Invalid answers';
  end if;
  if (select count(*) from jsonb_object_keys(p_answers)) > 20 or exists (
    select 1 from jsonb_each(p_answers) a
    where jsonb_typeof(a.value) <> 'string' or not exists (
      select 1 from public.daily_quiz_questions q
      join public.question_options o on o.question_id = q.question_id
      where q.quiz_id = p_quiz_id and q.question_id::text = a.key and o.id::text = (a.value #>> '{}')
    )
  ) then
    raise sqlstate '22023' using message = 'Invalid answers';
  end if;

  return (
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
      'percentage', (count(*) filter (where status = 'correct')) * 5,
      'reviews', jsonb_agg(jsonb_build_object(
        'questionId', question_id, 'selectedOptionId', selected, 'status', status,
        'correctOptionId', correct_option_id, 'explanation', explanation, 'youtubeId', youtube_id
      ) order by position)
    ) from marked
  );
end;
$$;

revoke all on all functions in schema quiz_private from public, anon, authenticated, service_role;
revoke all on function public.get_daily_quiz(smallint) from public, anon, authenticated, service_role;
revoke all on function public.submit_daily_quiz(smallint, uuid, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.get_daily_quiz(smallint) to anon, authenticated;
grant execute on function public.submit_daily_quiz(smallint, uuid, jsonb) to anon, authenticated;

commit;
