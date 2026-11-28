begin;

-- Hold quiz membership writes until the backfill and registration trigger are in place.
lock table public.daily_quiz_questions in share row exclusive mode;

create table quiz_private.question_bank (
  id uuid primary key default gen_random_uuid(),
  grade_id smallint not null references public.grades (id),
  registered_at timestamptz not null default statement_timestamp(),
  unique (id, grade_id)
);

create table quiz_private.question_versions (
  question_id uuid primary key,
  bank_id uuid not null,
  grade_id smallint not null,
  version integer not null check (version > 0),
  source_type text not null check (source_type in ('legacy', 'manual', 'imported', 'generated')),
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  registered_at timestamptz not null default statement_timestamp(),
  unique (bank_id, version),
  foreign key (bank_id, grade_id) references quiz_private.question_bank (id, grade_id),
  foreign key (question_id, grade_id) references public.questions (id, grade_id)
);

alter table quiz_private.question_bank enable row level security;
alter table quiz_private.question_versions enable row level security;

with registered as (
  insert into quiz_private.question_bank (id, grade_id)
  select id, grade_id from public.questions
  returning id, grade_id
)
insert into quiz_private.question_versions (question_id, bank_id, grade_id, version, source_type)
select id, id, grade_id, 1, 'legacy' from registered;

create function quiz_private.register_legacy_quiz_question()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from quiz_private.question_versions where question_id = new.question_id
  ) then
    insert into quiz_private.question_bank (id, grade_id)
    values (new.question_id, new.grade_id);

    insert into quiz_private.question_versions (question_id, bank_id, grade_id, version, source_type)
    values (new.question_id, new.question_id, new.grade_id, 1, 'legacy');
  end if;
  return new;
end;
$$;

-- The legacy editor still creates content before linking it to a quiz. Managed bank writes
-- will register their version before linking it, so this trigger leaves those rows alone.
create trigger register_legacy_quiz_question
after insert or update of question_id on public.daily_quiz_questions
for each row execute function quiz_private.register_legacy_quiz_question();

-- Derive usage from the original links. In the legacy schema a future quiz can already
-- have published_at populated, while student availability still starts on the quiz date.
create view quiz_private.question_quiz_usage with (security_invoker = true) as
select v.bank_id, v.question_id, d.id as quiz_id, d.grade_id, d.quiz_date,
  l.position, d.published_at,
  case when d.published_at is not null then
    greatest(d.published_at, d.quiz_date::timestamp at time zone 'Asia/Colombo')
  end as available_from
from public.daily_quiz_questions l
join quiz_private.question_versions v on v.question_id = l.question_id
join public.daily_quizzes d on d.id = l.quiz_id;

revoke all on quiz_private.question_bank, quiz_private.question_versions, quiz_private.question_quiz_usage
  from public, anon, authenticated, service_role;
revoke all on function quiz_private.register_legacy_quiz_question()
  from public, anon, authenticated, service_role;

commit;
