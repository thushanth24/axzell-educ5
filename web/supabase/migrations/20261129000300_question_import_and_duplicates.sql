begin;

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

create function quiz_private.normalize_tamil(p_text text)
returns text language sql immutable strict set search_path = ''
as $$
  select btrim(
    regexp_replace(
      normalize(
        regexp_replace(p_text, '[' || chr(65279) || chr(8203) || ']', '', 'g'),
        NFC
      ),
      '[\s' || chr(160) || ']+',
      ' ',
      'g'
    )
  )
$$;

create function quiz_private.compute_question_hash(
  p_grade smallint, p_text text, p_options text[], p_correct smallint
)
returns text language sql immutable strict set search_path = ''
as $$
  select encode(
    sha256(
      convert_to(
        concat(
          '[',
          p_grade::text,
          ',',
          to_json(quiz_private.normalize_tamil(p_text))::text,
          ',[',
          (
            select string_agg(to_json(norm_opt)::text, ',' order by norm_opt collate "C")
            from (
              select quiz_private.normalize_tamil(val) as norm_opt
              from unnest(p_options) as val
            ) opts
          ),
          '],',
          to_json(quiz_private.normalize_tamil(p_options[p_correct]))::text,
          ']'
        ),
        'UTF8'
      )
    ),
    'hex'
  )
$$;

-- JSONB orders object keys. Normalize numeric scale so 1 and 1.0 identify the same parameters.
create function quiz_private.canonical_template_parameters(p_value jsonb)
returns jsonb language sql immutable strict set search_path = ''
as $$
  select case jsonb_typeof(p_value)
    when 'object' then coalesce((
      select jsonb_object_agg(key, quiz_private.canonical_template_parameters(value))
      from jsonb_each(p_value)
    ), '{}'::jsonb)
    when 'array' then coalesce((
      select jsonb_agg(quiz_private.canonical_template_parameters(value) order by position)
      from jsonb_array_elements(p_value) with ordinality as item(value, position)
    ), '[]'::jsonb)
    when 'number' then to_jsonb(trim_scale((p_value #>> '{}')::numeric))
    else p_value
  end
$$;

create function quiz_private.compute_template_fingerprint(p_id text, p_version integer, p_parameters jsonb)
returns text language sql immutable strict set search_path = ''
as $$
  select encode(sha256(convert_to(
    jsonb_build_array(p_id, p_version, quiz_private.canonical_template_parameters(p_parameters))::text, 'UTF8'
  )), 'hex')
$$;

create table quiz_private.import_batches (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique check (char_length(idempotency_key) between 1 and 128),
  plan_digest text not null check (plan_digest ~ '^[0-9a-f]{64}$'),
  creator_id uuid references auth.users(id) on delete set null,
  filename text check (char_length(filename) <= 255),
  schema_version integer not null default 1 check (schema_version = 1),
  status text not null default 'processing' check (status in ('processing', 'completed', 'partial', 'failed')),
  total_rows integer not null default 0 check (total_rows >= 0),
  valid_rows integer not null default 0 check (valid_rows >= 0),
  selected_rows integer not null default 0 check (selected_rows >= 0),
  imported_count integer not null default 0 check (imported_count >= 0),
  duplicate_count integer not null default 0 check (duplicate_count >= 0),
  error_count integer not null default 0 check (error_count >= 0),
  near_match_threshold numeric(4,3) not null default 0.450 check (near_match_threshold between 0.250 and 0.950),
  processed_chunks integer[] not null default '{}'::integer[],
  chunk_digests text[] not null default '{}'::text[],
  summary jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default statement_timestamp(),
  completed_at timestamptz
);

alter table quiz_private.import_batches enable row level security;
create index import_batches_created_idx on quiz_private.import_batches(created_at desc, id desc);

alter table quiz_private.question_bank
  add column normalized_hash text,
  add column template_fingerprint text;

alter table quiz_private.question_versions
  add column import_batch_id uuid references quiz_private.import_batches(id) on delete set null,
  add column template_fingerprint text;

create index question_versions_import_batch_idx
  on quiz_private.question_versions(import_batch_id) where import_batch_id is not null;
create unique index question_bank_grade_template_uidx
  on quiz_private.question_bank(grade_id, template_fingerprint) where template_fingerprint is not null;

-- Backfill normalized_hash for existing question versions and active bank entries.
with computed as (
  select
    v.question_id,
    v.bank_id,
    v.status,
    quiz_private.compute_question_hash(
      v.grade_id,
      q.body,
      (
        select array_agg(o.body order by o.position)
        from public.question_options o
        where o.question_id = v.question_id
      ),
      (
        select co.position
        from public.question_solutions s
        join public.question_options co on co.id = s.correct_option_id
        where s.question_id = v.question_id
      )
    ) as computed_hash
  from quiz_private.question_versions v
  join public.questions q on q.id = v.question_id
  where (select count(*) from public.question_options o where o.question_id = v.question_id) = 4
    and exists (select 1 from public.question_solutions s where s.question_id = v.question_id)
),
updated_versions as (
  update quiz_private.question_versions v
  set normalized_hash = c.computed_hash
  from computed c
  where v.question_id = c.question_id and v.normalized_hash is null
  returning v.bank_id, v.question_id
)
update quiz_private.question_bank b
set normalized_hash = c.computed_hash
from quiz_private.current_bank_questions cur
join computed c on c.question_id = cur.question_id
where b.id = cur.bank_id
  and cur.status <> 'archived';

create unique index question_bank_grade_hash_uidx
  on quiz_private.question_bank(grade_id, normalized_hash)
  where normalized_hash is not null;

create index questions_body_trgm_idx
  on public.questions using gist (quiz_private.normalize_tamil(body) extensions.gist_trgm_ops (siglen = 64));

create function quiz_private.bank_near_matches(p_grade smallint, p_text text)
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(match) order by match.similarity desc, match.bank_id), '[]'::jsonb)
  from (
    select b.id as bank_id, b.grade_id as grade, left(q.body, 220) as text,
      round(extensions.similarity(quiz_private.normalize_tamil(q.body), p_text)::numeric, 2) as similarity
    from public.questions q
    join quiz_private.question_versions v on v.question_id = q.id
    join quiz_private.question_bank b on b.id = v.bank_id
    where q.grade_id = p_grade and b.normalized_hash is not null
      and quiz_private.normalize_tamil(q.body) operator(extensions.%) p_text
      and not exists (
        select 1 from quiz_private.question_versions newer where newer.bank_id = v.bank_id and newer.version > v.version
      )
    order by quiz_private.normalize_tamil(q.body) operator(extensions.<->) p_text
    limit 3
  ) match
$$;

-- Update manual save and archive/restore RPCs to maintain normalized_hash and enforce uniqueness.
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
  next_version integer := 1;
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

  -- Use the existing authoring lock before claiming a bank hash.
  update quiz_private.authoring_lock set id = id where id = 1;

  if target is null then
    insert into quiz_private.question_bank (grade_id, normalized_hash)
    values (p_grade, v_hash) returning id into target;
  else
    perform 1 from quiz_private.question_bank where id = target and grade_id = p_grade for update;
    if not found then raise sqlstate 'P0002' using message = 'Question unavailable for this grade.'; end if;
    select * into current_version from quiz_private.current_bank_questions where bank_id = target;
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
    source_reference, source_permission, normalized_hash, creator_id
  ) values (
    content_id, target, p_grade, next_version, 'manual', p_category, p_topic, p_difficulty,
    source_reference, source_permission, v_hash, auth.uid()
  );
  return target;
end;
$$;

create or replace function public.admin_archive_bank_question(
  p_id uuid, p_expected_version uuid, p_expected_at timestamptz, p_archive boolean
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  current_version quiz_private.current_bank_questions%rowtype;
  v_hash text;
begin
  perform admin_private.require_access();
  perform 1 from quiz_private.question_bank where id = p_id for update;
  if not found then raise sqlstate 'P0002' using message = 'Question unavailable.'; end if;
  select * into current_version from quiz_private.current_bank_questions where bank_id = p_id;
  if current_version.question_id is distinct from p_expected_version
    or current_version.revision_at is distinct from p_expected_at then
    raise sqlstate '40001' using message = 'This question changed. Reload before saving.';
  end if;
  if p_archive is null or p_archive = (current_version.status = 'archived') then
    raise sqlstate '22023' using message = 'This question is already in the requested state.';
  end if;

  if p_archive then
    update quiz_private.question_bank set normalized_hash = null where id = p_id;
  else
    select quiz_private.compute_question_hash(
      current_version.grade_id,
      current_version.body,
      (select array_agg(o.body order by o.position) from public.question_options o where o.question_id = current_version.question_id),
      (select co.position from public.question_solutions s join public.question_options co on co.id = s.correct_option_id where s.question_id = current_version.question_id)
    ) into v_hash;
    update quiz_private.question_bank set normalized_hash = v_hash where id = p_id;
  end if;

  update quiz_private.question_versions set
    status = case when p_archive then 'archived' else 'draft' end, updated_at = clock_timestamp(),
    reviewer_id = null, approved_at = null
  where question_id = current_version.question_id;
  return p_id;
end;
$$;

create function public.admin_check_import_duplicates(
  p_rows jsonb, p_threshold numeric default 0.45
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_threshold real;
  v_item jsonb;
  v_row_index integer;
  v_grade smallint;
  v_hash text;
  v_template_fp text;
  v_norm_text text;
  v_exact_bank_id uuid;
  v_template_bank_id uuid;
  v_near jsonb;
  v_results jsonb := '[]'::jsonb;
begin
  perform admin_private.require_access();
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then
    raise sqlstate '22023' using message = 'Provide a valid array of up to 500 rows for duplicate checking.';
  end if;

  v_threshold := greatest(0.25, least(0.95, coalesce(p_threshold, 0.45)))::real;
  perform set_config('pg_trgm.similarity_threshold', v_threshold::text, true);

  for v_item in select value from jsonb_array_elements(p_rows) loop
    v_row_index := (v_item->>'row_index')::integer;
    v_grade := (v_item->>'grade')::smallint;
    v_hash := v_item->>'normalized_hash';
    v_template_fp := quiz_private.compute_template_fingerprint(
      v_item->>'template_id', (v_item->>'template_version')::integer, nullif(v_item->'parameters', 'null'::jsonb)
    );
    v_norm_text := quiz_private.normalize_tamil(coalesce(v_item->>'text', ''));

    select b.id into v_exact_bank_id
    from quiz_private.question_bank b
    where b.grade_id = v_grade and b.normalized_hash = v_hash
    limit 1;

    select b.id into v_template_bank_id
    from quiz_private.question_bank b
    where b.grade_id = v_grade and b.template_fingerprint = v_template_fp;
    v_near := case when v_exact_bank_id is not null or v_template_bank_id is not null then '[]'::jsonb
      else quiz_private.bank_near_matches(v_grade, v_norm_text) end;

    v_results := v_results || jsonb_build_array(jsonb_build_object(
      'row_index', v_row_index,
      'exact_match_bank_id', v_exact_bank_id,
      'template_match_bank_id', v_template_bank_id,
      'near_matches', v_near
    ));
  end loop;

  return v_results;
end;
$$;

create function public.admin_start_import_batch(
  p_idempotency_key text,
  p_filename text,
  p_total_rows integer,
  p_valid_rows integer,
  p_selected_rows integer,
  p_near_match_threshold numeric,
  p_plan_digest text
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_existing quiz_private.import_batches%rowtype;
begin
  perform admin_private.require_access();
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) not between 1 and 128 then
    raise sqlstate '22023' using message = 'Invalid import confirmation token.';
  end if;
  if p_plan_digest is null or p_plan_digest !~ '^[0-9a-f]{64}$'
    or p_total_rows is null or p_valid_rows is null or p_selected_rows is null
    or not (p_total_rows between 1 and 2000 and p_valid_rows between 1 and p_total_rows
      and p_selected_rows between 1 and p_valid_rows) then
    raise sqlstate '22023' using message = 'Invalid import selection or row counts.';
  end if;

  insert into quiz_private.import_batches (
    idempotency_key, plan_digest, creator_id, filename, total_rows, valid_rows, selected_rows, near_match_threshold
  ) values (
    btrim(p_idempotency_key),
    p_plan_digest,
    auth.uid(),
    nullif(left(btrim(coalesce(p_filename, '')), 255), ''),
    greatest(0, coalesce(p_total_rows, 0)),
    greatest(0, coalesce(p_valid_rows, 0)),
    greatest(0, coalesce(p_selected_rows, 0)),
    greatest(0.250, least(0.950, coalesce(p_near_match_threshold, 0.450)))
  )
  on conflict (idempotency_key) do nothing;

  select * into v_existing
  from quiz_private.import_batches
  where idempotency_key = btrim(p_idempotency_key)
  for update;
  if v_existing.creator_id is distinct from auth.uid() then
    raise sqlstate '42501' using message = 'This batch belongs to another administrator.';
  end if;
  if v_existing.plan_digest <> p_plan_digest or v_existing.total_rows <> p_total_rows
    or v_existing.valid_rows <> p_valid_rows or v_existing.selected_rows <> p_selected_rows then
    raise sqlstate '22023' using message = 'This batch already started. Retry with the original file and selection.';
  end if;

  return jsonb_build_object(
    'batch_id', v_existing.id,
    'already_completed', v_existing.status <> 'processing',
    'batch', to_jsonb(v_existing)
  );
end;
$$;

create function public.admin_import_batch_chunk(
  p_batch_id uuid, p_chunk_index integer, p_rows jsonb
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_batch quiz_private.import_batches%rowtype;
  v_item jsonb;
  v_row_index integer;
  v_grade smallint;
  v_category uuid;
  v_topic uuid;
  v_difficulty text;
  v_body text;
  v_explanation text;
  v_choices text[];
  v_correct smallint;
  v_image text;
  v_alt text;
  v_youtube text;
  v_source_ref text;
  v_source_perm text;
  v_template_id text;
  v_template_version integer;
  v_seed text;
  v_parameters jsonb;
  v_template_fp text;
  v_hash text;
  v_bank_id uuid;
  v_content_id uuid;
  v_imported integer := 0;
  v_duplicates integer := 0;
  v_errors integer := 0;
  v_outcomes jsonb := '[]'::jsonb;
  v_chunk_digest text;
  v_constraint text;
begin
  perform admin_private.require_access();
  if p_chunk_index is null or p_chunk_index < 0 or p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise sqlstate '22023' using message = 'Invalid import chunk payload.';
  end if;
  if jsonb_array_length(p_rows) not between 1 and 250 or octet_length(p_rows::text) > 4194304 then
    raise sqlstate '22023' using message = 'Import chunks must contain 1 to 250 rows within the payload limit.';
  end if;

  select * into v_batch from quiz_private.import_batches where id = p_batch_id and creator_id = auth.uid() for update;
  if not found then raise sqlstate 'P0002' using message = 'Import batch not found.'; end if;

  v_chunk_digest := encode(sha256(convert_to(p_rows::text, 'UTF8')), 'hex');
  if p_chunk_index < cardinality(v_batch.processed_chunks) then
    if v_batch.chunk_digests[p_chunk_index + 1] is distinct from v_chunk_digest then
      raise sqlstate '22023' using message = 'This chunk already saved different rows.';
    end if;
    return jsonb_build_object('skipped_chunk', true, 'outcomes', '[]'::jsonb);
  end if;
  if v_batch.status <> 'processing' or p_chunk_index <> cardinality(v_batch.processed_chunks)
    or jsonb_array_length(p_rows) + v_batch.imported_count + v_batch.duplicate_count + v_batch.error_count > v_batch.selected_rows then
    raise sqlstate '22023' using message = 'Unexpected import chunk or selected row count.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_rows) item
    where jsonb_typeof(item->'row_index') is distinct from 'number' or item->>'row_index' !~ '^[0-9]{1,4}$'
  ) then
    raise sqlstate '22023' using message = 'Each import row requires a valid row index.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_rows) item
    group by (item->>'row_index')::integer
    having count(*) > 1 or (item->>'row_index')::integer >= v_batch.total_rows
      or v_batch.summary @> jsonb_build_array(jsonb_build_object('row_index', (item->>'row_index')::integer))
  ) then
    raise sqlstate '22023' using message = 'Import rows must appear once and belong to the selected file.';
  end if;

  update quiz_private.authoring_lock set id = id where id = 1;

  for v_item in select value from jsonb_array_elements(p_rows) loop
    v_row_index := (v_item->>'row_index')::integer;
    begin
      v_grade := (v_item->>'grade')::smallint;
      v_category := (v_item->>'category_id')::uuid;
      v_topic := (v_item->>'topic_id')::uuid;
      v_difficulty := v_item->>'difficulty';
      v_body := quiz_private.bank_text(v_item->>'text');
      v_explanation := quiz_private.bank_text(v_item->>'explanation');
      v_correct := (v_item->>'correct')::smallint;
      v_image := nullif(quiz_private.bank_text(v_item->>'image_url'), '');
      v_alt := nullif(quiz_private.bank_text(v_item->>'image_alt'), '');
      v_youtube := nullif(quiz_private.bank_text(v_item->>'youtube_id'), '');
      v_source_ref := nullif(quiz_private.bank_text(v_item->>'source_reference'), '');
      v_source_perm := nullif(quiz_private.bank_text(v_item->>'source_permission'), '');
      v_template_id := nullif(quiz_private.bank_text(v_item->>'template_id'), '');
      v_template_version := (v_item->>'template_version')::integer;
      v_seed := nullif(quiz_private.bank_text(v_item->>'seed'), '');
      v_parameters := case when jsonb_typeof(v_item->'parameters') = 'object' then v_item->'parameters' else null end;

      select array_agg(quiz_private.bank_text(val) order by pos) into v_choices
      from jsonb_array_elements_text(v_item->'options') with ordinality as item(val, pos);

      if v_grade is null or v_grade not in (4, 5) or v_difficulty is null or v_difficulty not in ('easy', 'medium', 'hard')
        or v_body is null or char_length(v_body) not between 1 and 1600 or not quiz_private.has_tamil_letter(v_body)
        or v_explanation is null or char_length(v_explanation) not between 1 and 2000 or not quiz_private.has_tamil_letter(v_explanation)
        or v_correct is null or v_correct not between 1 and 4 or cardinality(v_choices) is distinct from 4
        or exists (select 1 from jsonb_array_elements(v_item->'options') choice where jsonb_typeof(choice) <> 'string')
        or exists (select 1 from unnest(v_choices) val
          where val is null or char_length(val) not between 1 and 300 or quiz_private.normalize_tamil(val) = '')
        or (select count(distinct quiz_private.normalize_tamil(val)) from unnest(v_choices) val) <> 4
        or (v_image is null) <> (v_alt is null) or char_length(v_image) > 1000 or char_length(v_alt) > 300
        or v_image !~ '^https://[^/@?#[:space:]]+([/?#][^[:space:]]*)?$'
        or v_youtube !~ '^[A-Za-z0-9_-]{11}$' then
        raise sqlstate '22023' using message = 'Invalid question structure or field limits.';
      end if;
      if (v_template_id is not null or v_template_version is not null or v_seed is not null
        or (v_item ? 'parameters' and v_item->'parameters' <> 'null'::jsonb))
        and (v_template_id is null or char_length(v_template_id) > 120 or v_template_version is null
          or v_template_version < 1 or v_parameters is null or char_length(v_seed) > 200) then
        raise sqlstate '22023' using message = 'Template metadata requires an ID, positive version and parameters object.';
      end if;

      perform 1 from quiz_private.question_categories where id = v_category and active for share;
      if not found or not exists (
        select 1 from quiz_private.question_topics t
        left join quiz_private.question_topics parent on parent.id = t.parent_id
        where t.id = v_topic and t.category_id = v_category and t.active and v_grade = any(t.grades)
          and (t.parent_id is null or (parent.active and v_grade = any(parent.grades)))
      ) then
        raise sqlstate '22023' using message = 'Inactive or grade-mismatched category/topic.';
      end if;

      v_hash := quiz_private.compute_question_hash(v_grade, v_body, v_choices, v_correct);
      v_template_fp := quiz_private.compute_template_fingerprint(v_template_id, v_template_version, v_parameters);

      insert into quiz_private.question_bank (grade_id, normalized_hash, template_fingerprint)
      values (v_grade, v_hash, v_template_fp) returning id into v_bank_id;

      insert into public.questions (grade_id, body, image_url, image_alt)
      values (v_grade, v_body, v_image, v_alt) returning id into v_content_id;

      insert into public.question_options (question_id, position, body)
      select v_content_id, pos, val from unnest(v_choices) with ordinality as item(val, pos);

      insert into public.question_solutions (question_id, correct_option_id, explanation, youtube_id)
      select v_content_id, id, v_explanation, v_youtube from public.question_options
      where question_id = v_content_id and position = v_correct;

      insert into quiz_private.question_versions (
        question_id, bank_id, grade_id, version, source_type, status, category_id, topic_id, difficulty,
        source_reference, source_permission, template_id, template_version, generation_seed,
        generated_parameters, normalized_hash, template_fingerprint, import_batch_id, creator_id
      ) values (
        v_content_id, v_bank_id, v_grade, 1, 'imported', 'pending_review', v_category, v_topic, v_difficulty,
        v_source_ref, v_source_perm, v_template_id, v_template_version, v_seed,
        v_parameters, v_hash, v_template_fp, p_batch_id, auth.uid()
      );

      v_imported := v_imported + 1;
      v_outcomes := v_outcomes || jsonb_build_array(jsonb_build_object(
        'row_index', v_row_index, 'outcome', 'imported', 'bank_id', v_bank_id, 'reason', null
      ));
    exception
      when unique_violation then
        get stacked diagnostics v_constraint = constraint_name;
        if v_constraint not in ('question_bank_grade_hash_uidx', 'question_bank_grade_template_uidx') then
          raise;
        end if;
        v_duplicates := v_duplicates + 1;
        v_outcomes := v_outcomes || jsonb_build_array(jsonb_build_object(
          'row_index', v_row_index, 'outcome', 'duplicate', 'bank_id', null,
          'reason', case when v_constraint = 'question_bank_grade_template_uidx'
            then 'Template parameters already exist in this grade.' else 'Exact duplicate already exists in this grade.' end
        ));
      when data_exception or integrity_constraint_violation then
        v_errors := v_errors + 1;
        v_outcomes := v_outcomes || jsonb_build_array(jsonb_build_object(
          'row_index', v_row_index, 'outcome', 'error', 'bank_id', null,
          'reason', SQLERRM
        ));
    end;
  end loop;

  update quiz_private.import_batches set
    imported_count = imported_count + v_imported,
    duplicate_count = duplicate_count + v_duplicates,
    error_count = error_count + v_errors,
    processed_chunks = array_append(processed_chunks, p_chunk_index),
    chunk_digests = array_append(chunk_digests, v_chunk_digest),
    summary = summary || v_outcomes
  where id = p_batch_id;

  return jsonb_build_object('skipped_chunk', false, 'outcomes', v_outcomes);
end;
$$;

create function public.admin_finish_import_batch(p_batch_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_batch quiz_private.import_batches%rowtype;
  v_final_errors integer;
  v_status text;
begin
  perform admin_private.require_access();
  select * into v_batch from quiz_private.import_batches where id = p_batch_id and creator_id = auth.uid() for update;
  if not found then raise sqlstate 'P0002' using message = 'Import batch not found.'; end if;

  if v_batch.status <> 'processing' then
    return to_jsonb(v_batch);
  end if;

  if v_batch.imported_count + v_batch.duplicate_count + v_batch.error_count <> v_batch.selected_rows then
    raise sqlstate '22023' using message = 'The batch still has unprocessed rows. Retry the original selection.';
  end if;
  v_final_errors := v_batch.error_count + v_batch.total_rows - v_batch.valid_rows;
  v_status := case
    when v_batch.imported_count = 0 then 'failed'
    when v_batch.duplicate_count = 0 and v_final_errors = 0 then 'completed'
    else 'partial'
  end;

  update quiz_private.import_batches set
    error_count = v_final_errors,
    status = v_status,
    completed_at = clock_timestamp()
  where id = p_batch_id
  returning * into v_batch;

  return to_jsonb(v_batch);
end;
$$;

create function public.admin_import_batches(p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform admin_private.require_access();
  if p_offset is null or p_offset not between 0 and 1000000 then
    raise sqlstate '22023' using message = 'Batch page number is out of range.';
  end if;

  select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc, b.id desc), '[]'::jsonb)
  into v_result
  from (
    select id, filename, schema_version, status, total_rows, valid_rows, selected_rows,
      imported_count, duplicate_count, error_count, near_match_threshold, created_at, completed_at
    from quiz_private.import_batches
    order by created_at desc, id desc
    limit 26 offset p_offset
  ) b;

  return v_result;
end;
$$;

revoke all on quiz_private.import_batches
  from public, anon, authenticated, service_role;
revoke all on function
  quiz_private.normalize_tamil(text),
  quiz_private.compute_question_hash(smallint, text, text[], smallint),
  quiz_private.canonical_template_parameters(jsonb),
  quiz_private.compute_template_fingerprint(text, integer, jsonb),
  quiz_private.bank_near_matches(smallint, text)
  from public, anon, authenticated, service_role;
revoke all on function
  public.admin_check_import_duplicates(jsonb, numeric),
  public.admin_start_import_batch(text, text, integer, integer, integer, numeric, text),
  public.admin_import_batch_chunk(uuid, integer, jsonb),
  public.admin_finish_import_batch(uuid),
  public.admin_import_batches(integer)
  from public, anon, authenticated, service_role;
grant execute on function
  public.admin_check_import_duplicates(jsonb, numeric),
  public.admin_start_import_batch(text, text, integer, integer, integer, numeric, text),
  public.admin_import_batch_chunk(uuid, integer, jsonb),
  public.admin_finish_import_batch(uuid),
  public.admin_import_batches(integer)
  to authenticated;

commit;
