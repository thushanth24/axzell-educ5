alter table quiz_private.quiz_settings
  alter column question_count set default 20,
  alter column category_allocations set default '{"mathematics":6,"logical-reasoning":6,"environment":4,"tamil-language":2,"general-knowledge":2}'::jsonb,
  alter column difficulty_allocations set default '{"easy":8,"medium":8,"hard":4}'::jsonb;

update quiz_private.quiz_settings
set question_count = 20,
    category_allocations = '{"mathematics":6,"logical-reasoning":6,"environment":4,"tamil-language":2,"general-knowledge":2}'::jsonb,
    difficulty_allocations = '{"easy":8,"medium":8,"hard":4}'::jsonb,
    revision = revision + 1,
    updated_at = statement_timestamp()
where grade_id in (4, 5) and question_count <> 20;

alter table quiz_private.quiz_settings
  add constraint scholarship_quiz_settings_twenty_questions check (question_count = 20);

create function quiz_private.require_twenty_questions_for_release()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.published_at is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.published_at is not distinct from old.published_at then
    return new;
  end if;
  if (select count(*) from public.daily_quiz_questions where quiz_id = new.id) <> 20 then
    raise sqlstate '22023' using message = 'A daily quiz must have exactly 20 questions before release.';
  end if;
  return new;
end;
$$;

revoke all on function quiz_private.require_twenty_questions_for_release() from public, anon, authenticated;

create trigger require_twenty_questions_for_release
before insert or update of published_at on public.daily_quizzes
for each row execute function quiz_private.require_twenty_questions_for_release();
