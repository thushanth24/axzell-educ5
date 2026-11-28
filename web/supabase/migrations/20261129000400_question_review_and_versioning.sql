begin;

alter table quiz_private.question_versions
  add column rejection_reason text check (char_length(rejection_reason) <= 500),
  add column generation_batch_id uuid;

create index question_versions_generation_batch_idx on quiz_private.question_versions(generation_batch_id)
  where generation_batch_id is not null;

create table quiz_private.question_review_history (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references quiz_private.question_bank(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  version integer not null check (version > 0),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in (
    'created', 'edited', 'submitted_for_review', 'approved', 'rejected', 'revoked', 'archived', 'restored'
  )),
  from_status text check (from_status in ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  to_status text not null check (to_status in ('draft', 'pending_review', 'approved', 'rejected', 'archived')),
  reason text check (char_length(reason) <= 500),
  factual_verified boolean not null default false,
  created_at timestamptz not null default statement_timestamp()
);

alter table quiz_private.question_review_history enable row level security;
create index question_review_history_bank_idx
  on quiz_private.question_review_history(bank_id, created_at desc, id desc);

create function quiz_private.audit_import_review_entry()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into quiz_private.question_review_history (
    bank_id, question_id, version, actor_id, action, to_status, created_at
  ) values (
    new.bank_id, new.question_id, new.version, new.creator_id, 'submitted_for_review',
    'pending_review', new.registered_at
  );
  return new;
end;
$$;

create trigger audit_import_review_entry after insert on quiz_private.question_versions
for each row when (new.source_type = 'imported' and new.status = 'pending_review')
execute function quiz_private.audit_import_review_entry();

insert into quiz_private.question_review_history (
  bank_id, question_id, version, actor_id, action, to_status, created_at
)
select bank_id, question_id, version, creator_id, 'submitted_for_review', 'pending_review', registered_at
from quiz_private.question_versions where source_type = 'imported' and version = 1;

create table quiz_private.quiz_question_snapshots (
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  position smallint not null check (position > 0),
  bank_id uuid not null references quiz_private.question_bank(id),
  question_id uuid not null references public.questions(id),
  version integer not null check (version > 0),
  grade_id smallint not null references public.grades(id),
  body text not null,
  options jsonb not null,
  correct_position smallint not null check (correct_position between 1 and 4),
  correct_option_id uuid not null,
  explanation text not null,
  image_url text,
  image_alt text,
  youtube_id text,
  captured_at timestamptz not null default statement_timestamp(),
  primary key (quiz_id, position),
  unique (quiz_id, bank_id)
);

alter table quiz_private.quiz_question_snapshots enable row level security;

create table quiz_private.quiz_replacement_flags (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.daily_quizzes(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  bank_id uuid not null references quiz_private.question_bank(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  flagged_at timestamptz not null default statement_timestamp(),
  resolved_at timestamptz,
  unique (quiz_id, question_id)
);

alter table quiz_private.quiz_replacement_flags enable row level security;
create index quiz_replacement_flags_open_idx
  on quiz_private.quiz_replacement_flags(quiz_id) where resolved_at is null;

create function quiz_private.assert_version_schedulable(p_question_id uuid)
returns quiz_private.question_versions language plpgsql stable security definer set search_path = ''
as $$
declare
  v_row quiz_private.question_versions%rowtype;
begin
  select * into v_row from quiz_private.question_versions where question_id = p_question_id;
  if not found then
    raise sqlstate 'P0002' using message = 'Question version not found in the question bank.';
  end if;
  if v_row.status <> 'approved' then
    raise sqlstate '22023' using message = format(
      'Question version %s cannot be scheduled or published while in %s status.',
      v_row.version, v_row.status
    );
  end if;
  if exists (
    select 1 from quiz_private.question_versions newer
    where newer.bank_id = v_row.bank_id and newer.version > v_row.version
  ) then
    raise sqlstate '22023' using message = 'Use the latest approved version when publishing a quiz.';
  end if;
  return v_row;
end;
$$;

create function quiz_private.snapshot_quiz_questions(p_quiz_id uuid)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_link record;
  v_version quiz_private.question_versions%rowtype;
  v_count integer := 0;
begin
  if exists (select 1 from public.daily_quizzes where id = p_quiz_id and published_at is not null) then
    raise sqlstate '22023' using message = 'Snapshots can only be written from a draft quiz.';
  end if;
  delete from quiz_private.quiz_question_snapshots where quiz_id = p_quiz_id;

  for v_link in
    select l.quiz_id, l.grade_id, l.question_id, l.position,
      q.body, q.image_url, q.image_alt, s.correct_option_id, s.explanation, s.youtube_id,
      co.position as correct_position,
      (
        select jsonb_agg(jsonb_build_object('id', o.id, 'position', o.position, 'body', o.body) order by o.position)
        from public.question_options o where o.question_id = l.question_id
      ) as options
    from public.daily_quiz_questions l
    join public.questions q on q.id = l.question_id
    join public.question_solutions s on s.question_id = l.question_id
    join public.question_options co on co.id = s.correct_option_id
    where l.quiz_id = p_quiz_id
    order by l.position
  loop
    v_version := quiz_private.assert_version_schedulable(v_link.question_id);
    insert into quiz_private.quiz_question_snapshots (
      quiz_id, position, bank_id, question_id, version, grade_id, body, options,
      correct_position, correct_option_id, explanation, image_url, image_alt, youtube_id
    ) values (
      v_link.quiz_id, v_link.position, v_version.bank_id, v_link.question_id, v_version.version,
      v_link.grade_id, v_link.body, v_link.options, v_link.correct_position,
      v_link.correct_option_id, v_link.explanation, v_link.image_url, v_link.image_alt, v_link.youtube_id
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

create function quiz_private.flag_future_quizzes_for_question(p_bank_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_affected jsonb;
  v_now timestamptz := clock_timestamp();
begin
  with targets as (
    select u.quiz_id, u.grade_id, u.quiz_date, u.position, u.question_id
    from quiz_private.question_quiz_usage u
    where u.bank_id = p_bank_id
      and (u.available_from is null or u.available_from > v_now
        or quiz_private.quiz_has_replacement_flags(u.quiz_id))
  ),
  inserted as (
    insert into quiz_private.quiz_replacement_flags (quiz_id, question_id, bank_id, reason)
    select t.quiz_id, t.question_id, p_bank_id, left(p_reason, 500)
    from targets t
    on conflict (quiz_id, question_id) do update
      set reason = excluded.reason, flagged_at = statement_timestamp(), resolved_at = null
    returning quiz_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'quiz_id', t.quiz_id, 'grade_id', t.grade_id, 'quiz_date', t.quiz_date, 'position', t.position
  ) order by t.quiz_date, t.quiz_id), '[]'::jsonb)
  into v_affected
  from targets t;

  return v_affected;
end;
$$;

-- Update admin_save_bank_question to record audit history ('created' / 'edited') while preserving its 16-arg signature.
create or replace function public.admin_save_bank_question(
  p_id uuid, p_expected_version uuid, p_expected_at timestamptz, p_grade smallint,
  p_category uuid, p_topic uuid, p_difficulty text, p_text text, p_options text[],
  p_correct smallint, p_explanation text, p_image text, p_alt text, p_youtube text,
  p_source_reference text, p_source_permission text
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  target uuid := p_id;
  content_id uuid;
  current_version quiz_private.current_bank_questions%rowtype;
  previous_version quiz_private.question_versions%rowtype;
  next_version integer := 1;
  v_is_create boolean := (p_id is null);
  body text := quiz_private.bank_text(p_text);
  explanation text := quiz_private.bank_text(p_explanation);
  image text := nullif(quiz_private.bank_text(p_image), '');
  alt text := nullif(quiz_private.bank_text(p_alt), '');
  youtube text := nullif(quiz_private.bank_text(p_youtube), '');
  source_reference text := nullif(quiz_private.bank_text(p_source_reference), '');
  source_permission text := nullif(quiz_private.bank_text(p_source_permission), '');
  choices text[];
  v_hash text;
begin
  perform admin_private.require_access();
  if p_grade is null or p_grade not in (4, 5)
    or p_difficulty is null or p_difficulty not in ('easy', 'medium', 'hard') then
    raise sqlstate '22023' using message = 'Choose a grade and difficulty.';
  end if;
  if body is null or char_length(body) not between 1 and 1600 or not quiz_private.has_tamil_letter(body)
    or explanation is null or char_length(explanation) not between 1 and 2000
    or not quiz_private.has_tamil_letter(explanation) then
    raise sqlstate '22023' using message = 'Enter a Tamil question and explanation within their length limits.';
  end if;
  if p_correct is null or p_correct not between 1 and 4
    or array_ndims(p_options) is distinct from 1 or cardinality(p_options) is distinct from 4 then
    raise sqlstate '22023' using message = 'Provide four choices and select one correct answer.';
  end if;
  select array_agg(quiz_private.bank_text(value) order by position) into choices
  from unnest(p_options) with ordinality as item(value, position);
  if exists (select 1 from unnest(choices) value where value is null or char_length(value) not between 1 and 300)
    or (select count(distinct quiz_private.normalize_tamil(value)) from unnest(choices) value) <> 4 then
    raise sqlstate '22023' using message = 'Enter four different, non-empty choices within the length limit.';
  end if;
  if (image is null) <> (alt is null) or char_length(image) > 1000 or char_length(alt) > 300
    or image !~ '^https://[^/@?#[:space:]]+([/?#][^[:space:]]*)?$'
    or youtube !~ '^[A-Za-z0-9_-]{11}$' then
    raise sqlstate '22023' using message = 'Check the HTTPS image URL, alternative text or YouTube video ID.';
  end if;
  if char_length(source_reference) > 500 or char_length(source_permission) > 500 then
    raise sqlstate '22023' using message = 'Keep source and permission notes within 500 characters each.';
  end if;

  perform 1 from quiz_private.question_categories where id = p_category and active for share;
  if not found or not exists (
    select 1 from quiz_private.question_topics t
    left join quiz_private.question_topics parent on parent.id = t.parent_id
    where t.id = p_topic and t.category_id = p_category and t.active and p_grade = any(t.grades)
      and (t.parent_id is null or (parent.active and p_grade = any(parent.grades)))
  ) then
    raise sqlstate '22023' using message = 'Choose an active category and topic available in this grade.';
  end if;

  v_hash := quiz_private.compute_question_hash(p_grade, body, choices, p_correct);

  update quiz_private.authoring_lock set id = id where id = 1;
  if target is null then
    insert into quiz_private.question_bank (grade_id, normalized_hash)
    values (p_grade, v_hash) returning id into target;
  else
    perform 1 from quiz_private.question_bank where id = target and grade_id = p_grade for update;
    if not found then raise sqlstate 'P0002' using message = 'Question unavailable for this grade.'; end if;
    select * into current_version from quiz_private.current_bank_questions where bank_id = target;
    select * into previous_version from quiz_private.question_versions where question_id = current_version.question_id;
    if current_version.question_id is distinct from p_expected_version
      or current_version.revision_at is distinct from p_expected_at then
      raise sqlstate '40001' using message = 'This question changed. Reload before saving.';
    end if;
    if current_version.status = 'archived' then
      raise sqlstate '22023' using message = 'Restore this question before editing.';
    end if;
    update quiz_private.question_bank set normalized_hash = v_hash where id = target;
    next_version := current_version.version + 1;
  end if;

  insert into public.questions (grade_id, body, image_url, image_alt)
  values (p_grade, body, image, alt) returning id into content_id;
  insert into public.question_options (question_id, position, body)
  select content_id, position, value from unnest(choices) with ordinality as item(value, position);
  insert into public.question_solutions (question_id, correct_option_id, explanation, youtube_id)
  select content_id, id, explanation, youtube from public.question_options
  where question_id = content_id and position = p_correct;
  insert into quiz_private.question_versions (
    question_id, bank_id, grade_id, version, source_type, category_id, topic_id, difficulty,
    source_reference, source_permission, normalized_hash, creator_id,
    import_batch_id, generation_batch_id, template_id, template_version, generation_seed, generated_parameters
  ) values (
    content_id, target, p_grade, next_version, 'manual', p_category, p_topic, p_difficulty,
    source_reference, source_permission, v_hash, auth.uid(),
    previous_version.import_batch_id, previous_version.generation_batch_id,
    previous_version.template_id, previous_version.template_version,
    previous_version.generation_seed, previous_version.generated_parameters
  );

  insert into quiz_private.question_review_history (
    bank_id, question_id, version, actor_id, action, from_status, to_status
  ) values (
    target, content_id, next_version, auth.uid(),
    case when v_is_create then 'created' else 'edited' end,
    case when v_is_create then null else current_version.status end,
    'draft'
  );
  return target;
end;
$$;

create function public.admin_transition_bank_question(
  p_id uuid,
  p_expected_version uuid,
  p_expected_at timestamptz,
  p_action text,
  p_reason text default null,
  p_factual_verified boolean default false
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  current_version quiz_private.current_bank_questions%rowtype;
  v_next_status text;
  v_audit_action text;
  v_reason text := nullif(quiz_private.bank_text(p_reason), '');
  v_hash text;
  v_affected jsonb := '[]'::jsonb;
  v_updated_at timestamptz := clock_timestamp();
begin
  perform admin_private.require_access();
  update quiz_private.authoring_lock set id = id where id = 1;
  perform 1 from quiz_private.question_bank where id = p_id for update;
  if not found then raise sqlstate 'P0002' using message = 'Question unavailable.'; end if;

  select * into current_version from quiz_private.current_bank_questions where bank_id = p_id;
  if current_version.question_id is distinct from p_expected_version
    or current_version.revision_at is distinct from p_expected_at then
    raise sqlstate '40001' using message = 'This question changed. Reload before reviewing.';
  end if;

  if p_action in ('submit_for_review', 'approve') and (
    not exists (
      select 1 from quiz_private.question_categories c
      join quiz_private.question_topics t on t.category_id = c.id
      left join quiz_private.question_topics parent on parent.id = t.parent_id
      where c.id = current_version.category_id and t.id = current_version.topic_id
        and c.active and t.active and current_version.grade_id = any(t.grades)
        and (t.parent_id is null or (parent.active and current_version.grade_id = any(parent.grades)))
    )
    or not quiz_private.has_tamil_letter(current_version.body)
    or not exists (select 1 from public.question_solutions s where s.question_id = current_version.question_id
      and quiz_private.has_tamil_letter(s.explanation))
    or (select count(distinct quiz_private.normalize_tamil(o.body)) filter (
          where quiz_private.normalize_tamil(o.body) <> ''
        ) from public.question_options o where o.question_id = current_version.question_id) <> 4
  ) then
    raise sqlstate '22023' using message = 'Revalidate the Tamil content, answer choices and active taxonomy first.';
  end if;

  if p_action = 'submit_for_review' then
    if current_version.status not in ('draft', 'rejected') then
      raise sqlstate '22023' using message = 'Only draft or rejected questions can be submitted for review.';
    end if;
    if current_version.category_id is null or current_version.topic_id is null or current_version.difficulty is null then
      raise sqlstate '22023' using message = 'Classify category, topic, and difficulty before submitting for review.';
    end if;
    v_next_status := 'pending_review';
    v_audit_action := 'submitted_for_review';
  elsif p_action = 'approve' then
    if current_version.status <> 'pending_review' then
      raise sqlstate '22023' using message = 'Only pending-review questions can be approved.';
    end if;
    if current_version.category_id is null or current_version.topic_id is null or current_version.difficulty is null then
      raise sqlstate '22023' using message = 'Classify category, topic, and difficulty before approving.';
    end if;
    if coalesce(p_factual_verified, false) is false then
      raise sqlstate '22023' using message = 'Confirm factual and educational accuracy before approving.';
    end if;
    v_next_status := 'approved';
    v_audit_action := 'approved';
  elsif p_action = 'reject' then
    if current_version.status <> 'pending_review' then
      raise sqlstate '22023' using message = 'Only pending-review questions can be rejected.';
    end if;
    if v_reason is null or char_length(v_reason) > 500 then
      raise sqlstate '22023' using message = 'Enter a rejection reason (up to 500 characters).';
    end if;
    v_next_status := 'rejected';
    v_audit_action := 'rejected';
  elsif p_action = 'revoke' then
    if current_version.status <> 'approved' then
      raise sqlstate '22023' using message = 'Only approved questions can have approval revoked.';
    end if;
    if v_reason is null or char_length(v_reason) > 500 then
      raise sqlstate '22023' using message = 'Enter a reason for revoking approval (up to 500 characters).';
    end if;
    v_next_status := 'rejected';
    v_audit_action := 'revoked';
  elsif p_action = 'archive' then
    if current_version.status = 'archived' then
      raise sqlstate '22023' using message = 'This question is already archived.';
    end if;
    v_next_status := 'archived';
    v_audit_action := 'archived';
  elsif p_action = 'restore' then
    if current_version.status <> 'archived' then
      raise sqlstate '22023' using message = 'Only archived questions can be restored.';
    end if;
    v_next_status := 'draft';
    v_audit_action := 'restored';
  else
    raise sqlstate '22023' using message = 'Unsupported review action.';
  end if;

  if v_next_status = 'archived' then
    update quiz_private.question_bank set normalized_hash = null where id = p_id;
  elsif current_version.status = 'archived' then
    select quiz_private.compute_question_hash(
      current_version.grade_id,
      current_version.body,
      (select array_agg(o.body order by o.position) from public.question_options o where o.question_id = current_version.question_id),
      (select co.position from public.question_solutions s join public.question_options co on co.id = s.correct_option_id where s.question_id = current_version.question_id)
    ) into v_hash;
    update quiz_private.question_bank set normalized_hash = v_hash where id = p_id;
  end if;

  update quiz_private.question_versions set
    status = v_next_status,
    updated_at = v_updated_at,
    reviewer_id = case
      when v_next_status in ('approved', 'rejected') then auth.uid()
      else null
    end,
    approved_at = case
      when v_next_status = 'approved' then v_updated_at
      else null
    end,
    rejection_reason = case
      when v_next_status = 'rejected' then v_reason
      else null
    end
  where question_id = current_version.question_id;

  insert into quiz_private.question_review_history (
    bank_id, question_id, version, actor_id, action, from_status, to_status, reason, factual_verified
  ) values (
    p_id, current_version.question_id, current_version.version, auth.uid(),
    v_audit_action, current_version.status, v_next_status, v_reason, coalesce(p_factual_verified, false)
  );

  if p_action in ('revoke', 'archive') then
    v_affected := quiz_private.flag_future_quizzes_for_question(
      p_id,
      coalesce(v_reason, 'Question archived while linked to an upcoming quiz.')
    );
  elsif p_action = 'approve' then
    update quiz_private.quiz_replacement_flags set resolved_at = v_updated_at
    where question_id = current_version.question_id and resolved_at is null;
  end if;

  return jsonb_build_object(
    'id', p_id,
    'version', current_version.version,
    'status', v_next_status,
    'updated_at', v_updated_at,
    'affected_future_quizzes', v_affected
  );
end;
$$;

-- Keep admin_archive_bank_question delegating to admin_transition_bank_question for backward compatibility + audit history.
create or replace function public.admin_archive_bank_question(
  p_id uuid, p_expected_version uuid, p_expected_at timestamptz, p_archive boolean
)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  if p_archive is null then
    raise sqlstate '22023' using message = 'Choose whether to archive or restore.';
  end if;
  perform public.admin_transition_bank_question(
    p_id, p_expected_version, p_expected_at,
    case when p_archive then 'archive' else 'restore' end,
    null, false
  );
  return p_id;
end;
$$;

create function public.admin_bulk_review_questions(
  p_items jsonb,
  p_action text,
  p_reason text default null,
  p_factual_verified boolean default false
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_item jsonb;
  v_id uuid;
  v_version_id uuid;
  v_updated_at timestamptz;
  v_result jsonb;
  v_updated integer := 0;
  v_conflicts integer := 0;
  v_errors integer := 0;
  v_outcomes jsonb := '[]'::jsonb;
begin
  perform admin_private.require_access();
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 200 then
    raise sqlstate '22023' using message = 'Select between 1 and 200 questions for a batch review action.';
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_id := (v_item->>'id')::uuid;
    v_version_id := (v_item->>'version_id')::uuid;
    v_updated_at := (v_item->>'updated_at')::timestamptz;
    begin
      v_result := public.admin_transition_bank_question(
        v_id, v_version_id, v_updated_at, p_action, p_reason, p_factual_verified
      );
      v_updated := v_updated + 1;
      v_outcomes := v_outcomes || jsonb_build_array(jsonb_build_object(
        'id', v_id, 'outcome', 'updated', 'status', v_result->>'status',
        'affected_future_quizzes', v_result->'affected_future_quizzes', 'reason', null
      ));
    exception
      when sqlstate '40001' then
        v_conflicts := v_conflicts + 1;
        v_outcomes := v_outcomes || jsonb_build_array(jsonb_build_object(
          'id', v_id, 'outcome', 'conflict', 'status', null, 'reason', SQLERRM
        ));
      when others then
        v_errors := v_errors + 1;
        v_outcomes := v_outcomes || jsonb_build_array(jsonb_build_object(
          'id', v_id, 'outcome', 'error', 'status', null, 'reason', SQLERRM
        ));
    end;
  end loop;

  return jsonb_build_object(
    'updated_count', v_updated,
    'conflict_count', v_conflicts,
    'error_count', v_errors,
    'outcomes', v_outcomes
  );
end;
$$;

create function public.admin_review_queue(
  p_status text default 'pending_review',
  p_grade smallint default null,
  p_category uuid default null,
  p_import_batch uuid default null,
  p_template_id text default null,
  p_offset integer default 0,
  p_generation_batch uuid default null
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_result jsonb;
  v_status text := coalesce(nullif(btrim(p_status), ''), 'pending_review');
  v_template text := nullif(quiz_private.bank_text(p_template_id), '');
begin
  perform admin_private.require_access();
  perform set_config('pg_trgm.similarity_threshold', '0.45', true);
  if v_status not in ('draft', 'pending_review', 'approved', 'rejected') then
    raise sqlstate '22023' using message = 'Invalid review queue status filter.';
  end if;
  if p_offset is null or p_offset not between 0 and 1000000 then
    raise sqlstate '22023' using message = 'Page number is out of range.';
  end if;

  select coalesce(jsonb_agg(item order by item.revision_at desc, item.id), '[]'::jsonb)
  into v_result
  from (
    select
      q.bank_id as id,
      q.question_id as version_id,
      q.version,
      q.grade_id as grade,
      q.status,
      q.source_type as source,
      q.difficulty,
      q.category_name,
      q.topic_name,
      q.subtopic_name,
      q.body as text,
      choices.items as options,
      correct.position as correct,
      s.explanation,
      q.image_url,
      q.image_alt,
      s.youtube_id,
      q.source_reference,
      q.source_permission,
      q.import_batch_id,
      q.generation_batch_id,
      q.template_id,
      q.template_version,
      q.rejection_reason,
      q.revision_at,
      q.revision_at as updated_at,
      coalesce((
        select jsonb_agg(neighbor.item order by neighbor.rank)
        from jsonb_array_elements(quiz_private.bank_near_matches(q.grade_id, quiz_private.normalize_tamil(q.body)))
          with ordinality as neighbor(item, rank)
        where (neighbor.item->>'bank_id')::uuid <> q.bank_id
      ), '[]'::jsonb) as near_matches
    from (
      select current.*, v.import_batch_id, v.generation_batch_id, v.rejection_reason
      from quiz_private.current_bank_questions current
      join quiz_private.question_versions v on v.question_id = current.question_id
      where current.status = v_status
        and (p_grade is null or current.grade_id = p_grade)
        and (p_category is null or current.category_id = p_category)
        and (p_import_batch is null or v.import_batch_id = p_import_batch)
        and (p_generation_batch is null or v.generation_batch_id = p_generation_batch)
        and (v_template is null or current.template_id = v_template)
      order by current.revision_at desc, current.bank_id
      limit 26 offset p_offset
    ) q
    cross join lateral (
      select jsonb_agg(o.body order by slot.position) as items
      from generate_series(1, 4) slot(position)
      left join public.question_options o on o.position = slot.position and o.question_id = q.question_id
    ) choices
    left join public.question_solutions s on s.question_id = q.question_id
    left join public.question_options correct on correct.id = s.correct_option_id
  ) item;

  return v_result;
end;
$$;

-- Extend admin_bank_question to include rejection_reason, review_history, and open replacement flags.
create or replace function public.admin_bank_question(p_id uuid, p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  result jsonb;
begin
  perform admin_private.require_access();
  if p_offset is null or p_offset not between 0 and 1000000 then
    raise sqlstate '22023' using message = 'Usage page number is out of range.';
  end if;
  select quiz_private.bank_question_payload(q)
    || jsonb_build_object('rejection_reason', qv.rejection_reason)
    || (
      select jsonb_build_object(
        'published_count', count(*) filter (where u.available_from <= statement_timestamp()),
        'last_published_date', max(u.quiz_date) filter (where u.available_from <= statement_timestamp()),
        'scheduled_count', count(*) filter (where u.available_from > statement_timestamp())
      ) from quiz_private.question_quiz_usage u where u.bank_id = q.bank_id
    )
    || jsonb_build_object('usage', coalesce((
      select jsonb_agg(to_jsonb(u) order by u.quiz_date desc, u.quiz_id)
      from (
        select u.quiz_id, u.grade_id, u.quiz_date, u.position,
          case when u.available_from is null then 'draft'
               when u.available_from > statement_timestamp() then 'scheduled' else 'published' end as state
        from quiz_private.question_quiz_usage u where u.bank_id = q.bank_id
        order by u.quiz_date desc, u.quiz_id limit 26 offset p_offset
      ) u
    ), '[]'::jsonb))
    || jsonb_build_object('review_history', coalesce((
      select jsonb_agg(to_jsonb(h) order by h.created_at desc, h.id desc)
      from (
        select id, version, actor_id, action, from_status, to_status, reason, factual_verified, created_at
        from quiz_private.question_review_history
        where bank_id = q.bank_id
        order by created_at desc, id desc
        limit 25
      ) h
    ), '[]'::jsonb))
    || jsonb_build_object('replacement_flags', coalesce((
      select jsonb_agg(to_jsonb(f) order by f.flagged_at desc)
      from (
        select f.quiz_id, d.grade_id, d.quiz_date, f.reason, f.flagged_at
        from quiz_private.quiz_replacement_flags f
        join public.daily_quizzes d on d.id = f.quiz_id
        where f.bank_id = q.bank_id and f.resolved_at is null
        order by f.flagged_at desc
      ) f
    ), '[]'::jsonb))
  into result from quiz_private.current_bank_questions q
  join quiz_private.question_versions qv on qv.question_id = q.question_id
  where q.bank_id = p_id;
  return result;
end;
$$;

-- Flags apply only while the affected content version is still assigned.
create function quiz_private.quiz_has_replacement_flags(p_quiz_id uuid)
returns boolean language sql stable set search_path = ''
as $$
  select exists (
    select 1 from quiz_private.quiz_replacement_flags f
    join public.daily_quiz_questions link on link.quiz_id = f.quiz_id and link.question_id = f.question_id
    where f.quiz_id = p_quiz_id and f.resolved_at is null
  )
$$;

create or replace function quiz_private.guard_quiz()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' and old.published_at is not null then
    if tg_op = 'UPDATE' and new.published_at is null and new.id = old.id
      and new.grade_id = old.grade_id and new.quiz_date = old.quiz_date
      and (greatest(old.published_at, old.quiz_date::timestamp at time zone 'Asia/Colombo') > clock_timestamp()
        or quiz_private.quiz_has_replacement_flags(old.id)) then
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
    if quiz_private.quiz_has_replacement_flags(new.id) then
      raise sqlstate '22023' using message = 'Replace flagged questions before publishing this quiz.';
    end if;
    if quiz_private.snapshot_quiz_questions(new.id) <> 20 then
      raise sqlstate '22023' using message = 'Publishing requires 20 approved question versions.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function quiz_private.guard_question_content()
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
  if exists (
    select 1 from quiz_private.question_versions v
    where v.question_id in (old_id, new_id) and v.status <> 'draft'
  ) then
    raise exception 'Questions in review or previously reviewed require a new content version';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function public.get_daily_quiz(p_grade smallint)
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
  where d.grade_id = p_grade and d.quiz_date = quiz_private.colombo_date() and d.published_at <= statement_timestamp() and not quiz_private.quiz_has_replacement_flags(d.id);
$$;

create or replace function public.submit_daily_quiz(p_grade smallint, p_quiz_id uuid, p_answers jsonb)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.daily_quizzes d where d.id = p_quiz_id and d.grade_id = p_grade
      and d.quiz_date = quiz_private.colombo_date() and d.published_at <= statement_timestamp() and not quiz_private.quiz_has_replacement_flags(d.id)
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

create or replace function public.admin_quiz_editor(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare item jsonb;
begin
  item := public.admin_quiz(p_id);
  return item || jsonb_build_object(
    'version', md5(item::text),
    'reviewedVersionIds', coalesce((
      select jsonb_agg(l.question_id order by l.position)
      from public.daily_quiz_questions l join quiz_private.question_versions v on v.question_id = l.question_id
      where l.quiz_id = p_id and v.source_type <> 'legacy'
    ), '[]'::jsonb),
    'needsReplacement', quiz_private.quiz_has_replacement_flags(p_id)
  );
end;
$$;

create or replace function public.admin_quizzes(p_grade smallint, p_state text, p_offset integer)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return coalesce((
    select jsonb_agg(to_jsonb(q) order by q.date desc, q.grade, q.id)
    from (
      select d.id, d.grade_id as grade, d.quiz_date as date, d.published_at as "publishedAt",
        (select count(*) from public.daily_quiz_questions where quiz_id = d.id) as count,
        quiz_private.quiz_has_replacement_flags(d.id) as "needsReplacement"
      from public.daily_quizzes d
      where (p_grade is null or d.grade_id = p_grade)
        and (p_state is null or (p_state = 'draft' and d.published_at is null)
          or (p_state = 'published' and d.published_at is not null))
      order by d.quiz_date desc, d.grade_id, d.id limit 26 offset greatest(p_offset, 0)
    ) q
  ), '[]'::jsonb);
end;
$$;

create function public.admin_save_reviewed_quiz(
  p_id uuid, p_grade smallint, p_date date, p_versions uuid[], p_version text, p_publish boolean
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  target uuid := p_id;
  previous jsonb;
  question_id uuid;
begin
  perform admin_private.require_access();
  if p_grade is null or p_grade not in (4, 5) or p_date is null
    or cardinality(p_versions) is null or cardinality(p_versions) not between 1 and 20
    or array_ndims(p_versions) <> 1 or (p_publish and (cardinality(p_versions) <> 20 or p_date < quiz_private.colombo_date()))
    or (select count(distinct id) from unnest(p_versions) id) <> cardinality(p_versions) then
    raise sqlstate '22023' using message = 'Choose a grade, date and distinct approved versions. Publishing requires 20 and a current or future date.';
  end if;

  update quiz_private.authoring_lock set id = id where id = 1;
  foreach question_id in array p_versions loop
    if (quiz_private.assert_version_schedulable(question_id)).grade_id <> p_grade then
      raise sqlstate '22023' using message = 'All questions must match the quiz grade.';
    end if;
  end loop;

  if target is null then
    insert into public.daily_quizzes(grade_id, quiz_date) values (p_grade, p_date) returning id into target;
  else
    previous := public.admin_quiz(target);
    if previous is null or previous->>'publishedAt' is not null or (previous->>'grade')::smallint <> p_grade then
      raise sqlstate '22023' using message = 'This quiz is unavailable for editing.';
    end if;
    if md5(previous::text) is distinct from p_version then
      raise sqlstate '40001' using message = 'This draft changed. Reload the page before editing.';
    end if;
    update public.daily_quizzes set quiz_date = p_date where id = target;
  end if;

  delete from public.daily_quiz_questions where quiz_id = target;
  insert into public.daily_quiz_questions(quiz_id, grade_id, question_id, position)
  select target, p_grade, selected.id, selected.position
  from unnest(p_versions) with ordinality selected(id, position);

  update quiz_private.quiz_replacement_flags f set resolved_at = statement_timestamp()
  where f.quiz_id = target and f.resolved_at is null and not (f.question_id = any(p_versions));
  if p_publish then
    update public.daily_quizzes set published_at = statement_timestamp() where id = target;
  end if;
  return target;
end;
$$;

create function public.admin_reopen_scheduled_quiz(p_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  update quiz_private.authoring_lock set id = id where id = 1;
  update public.daily_quizzes d set published_at = null
  where d.id = p_id and d.published_at is not null and (
    greatest(d.published_at, d.quiz_date::timestamp at time zone 'Asia/Colombo') > clock_timestamp()
    or quiz_private.quiz_has_replacement_flags(d.id)
  );
  if not found then raise sqlstate '22023' using message = 'Only an unreleased or blocked quiz can be reopened.'; end if;
  return p_id;
end;
$$;

revoke all on quiz_private.question_review_history, quiz_private.quiz_question_snapshots, quiz_private.quiz_replacement_flags
  from public, anon, authenticated, service_role;
revoke all on function
  quiz_private.assert_version_schedulable(uuid),
  quiz_private.snapshot_quiz_questions(uuid),
  quiz_private.flag_future_quizzes_for_question(uuid, text),
  quiz_private.quiz_has_replacement_flags(uuid),
  quiz_private.audit_import_review_entry()
  from public, anon, authenticated, service_role;
revoke all on function
  public.admin_transition_bank_question(uuid, uuid, timestamptz, text, text, boolean),
  public.admin_bulk_review_questions(jsonb, text, text, boolean),
  public.admin_review_queue(text, smallint, uuid, uuid, text, integer, uuid),
  public.admin_save_reviewed_quiz(uuid, smallint, date, uuid[], text, boolean),
  public.admin_reopen_scheduled_quiz(uuid)
  from public, anon, authenticated, service_role;
grant execute on function
  public.admin_transition_bank_question(uuid, uuid, timestamptz, text, text, boolean),
  public.admin_bulk_review_questions(jsonb, text, text, boolean),
  public.admin_review_queue(text, smallint, uuid, uuid, text, integer, uuid),
  public.admin_save_reviewed_quiz(uuid, smallint, date, uuid[], text, boolean),
  public.admin_reopen_scheduled_quiz(uuid)
  to authenticated;

commit;
