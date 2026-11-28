begin;

-- Additional mathematics topics for deterministic templates (preserving existing slugs).
insert into quiz_private.question_topics (category_id, slug, name_ta, grades)
select c.id, seed.slug, seed.name_ta, array[4,5]::smallint[]
from (values
  ('mathematics', 'fractions', 'பின்னங்கள்'),
  ('mathematics', 'time-and-calendar', 'நேரமும் நாட்காட்டியும்'),
  ('mathematics', 'geometry', 'வடிவியலும் அளவீடும்')
) as seed(category, slug, name_ta)
join quiz_private.question_categories c on c.slug = seed.category
on conflict (category_id, slug) do nothing;

create table quiz_private.question_templates (
  template_id text not null check (template_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(template_id) <= 120),
  version integer not null check (version > 0),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  category_slug text not null,
  topic_slug text not null,
  subtopic_slug text,
  grades smallint[] not null check (grades <@ array[4,5]::smallint[] and cardinality(grades) > 0),
  difficulties text[] not null check (difficulties <@ array['easy','medium','hard']::text[] and cardinality(difficulties) > 0),
  enabled boolean not null default true,
  approval_status text not null default 'draft' check (approval_status in ('draft', 'approved', 'revoked')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  revocation_reason text check (char_length(revocation_reason) <= 500),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  updated_at timestamptz not null default statement_timestamp(),
  primary key (template_id, version)
);

alter table quiz_private.question_templates enable row level security;

create function quiz_private.valid_generation_config(p_template_id text, p_config jsonb)
returns boolean language plpgsql immutable set search_path = ''
as $$
declare
  lower_bound numeric;
  upper_bound numeric;
begin
  if p_config is null or jsonb_typeof(p_config) <> 'object' then return false; end if;
  if p_template_id <> 'math-add-two-digit' then return p_config = '{}'::jsonb; end if;
  if p_config - array['minScale','maxScale'] <> '{}'::jsonb
    or (p_config ? 'minScale' and jsonb_typeof(p_config->'minScale') <> 'number')
    or (p_config ? 'maxScale' and jsonb_typeof(p_config->'maxScale') <> 'number') then return false; end if;
  lower_bound := coalesce((p_config->>'minScale')::numeric, 1);
  upper_bound := coalesce((p_config->>'maxScale')::numeric, 10);
  return lower_bound = trunc(lower_bound) and upper_bound = trunc(upper_bound)
    and lower_bound between 1 and upper_bound and upper_bound <= 10;
end;
$$;

alter table quiz_private.question_templates
  add check (quiz_private.valid_generation_config(template_id, config));

create table quiz_private.template_audit_history (
  id uuid primary key default gen_random_uuid(),
  template_id text not null,
  version integer not null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('synced', 'approved', 'revoked', 'enabled', 'disabled', 'config_updated')),
  reason text check (char_length(reason) <= 500),
  details jsonb,
  created_at timestamptz not null default statement_timestamp(),
  foreign key (template_id, version) references quiz_private.question_templates(template_id, version) on delete cascade
);

alter table quiz_private.template_audit_history enable row level security;
create index template_audit_history_tpl_idx
  on quiz_private.template_audit_history(template_id, version, created_at desc);

create table quiz_private.generation_settings (
  id integer primary key default 1 check (id = 1),
  auto_approve_generated boolean not null default false,
  max_batch_size integer not null default 500 check (max_batch_size between 25 and 500),
  updated_at timestamptz not null default statement_timestamp()
);

insert into quiz_private.generation_settings (id, auto_approve_generated, max_batch_size)
values (1, false, 500);

alter table quiz_private.generation_settings enable row level security;

create table quiz_private.generation_batches (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique check (char_length(idempotency_key) between 1 and 128),
  creator_id uuid references auth.users(id) on delete set null,
  template_id text,
  template_version integer,
  plan_digest text not null,
  grade_id smallint not null references public.grades(id),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  base_seed text not null check (char_length(base_seed) between 1 and 200),
  requested_count integer not null check (requested_count > 0),
  generated_count integer not null check (generated_count >= 0),
  saved_count integer not null default 0 check (saved_count >= 0),
  duplicate_count integer not null default 0 check (duplicate_count >= 0),
  error_count integer not null default 0 check (error_count >= 0),
  auto_approved boolean not null default false,
  status text not null check (status in ('completed', 'partial', 'failed')),
  created_at timestamptz not null default statement_timestamp(),
  completed_at timestamptz not null default statement_timestamp()
);

alter table quiz_private.generation_batches enable row level security;
create index generation_batches_created_idx
  on quiz_private.generation_batches(created_at desc, id desc);

alter table quiz_private.question_versions
  add foreign key (generation_batch_id) references quiz_private.generation_batches(id) on delete set null;

create index if not exists question_versions_generation_batch_idx
  on quiz_private.question_versions(generation_batch_id) where generation_batch_id is not null;

create function public.admin_sync_templates(p_templates jsonb)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_item jsonb;
  v_count integer := 0;
begin
  perform admin_private.require_access();
  if p_templates is null or jsonb_typeof(p_templates) <> 'array' then
    raise sqlstate '22023' using message = 'Provide a valid template metadata array.';
  end if;

  for v_item in select value from jsonb_array_elements(p_templates) loop
    insert into quiz_private.question_templates (
      template_id, version, name, category_slug, topic_slug, subtopic_slug, grades, difficulties, config
    ) values (
      v_item->>'id',
      (v_item->>'version')::integer,
      v_item->>'name',
      v_item->>'categorySlug',
      v_item->>'topicSlug',
      nullif(v_item->>'subtopicSlug', ''),
      (select array_agg(val::smallint) from jsonb_array_elements_text(v_item->'grades') val),
      (select array_agg(val) from jsonb_array_elements_text(v_item->'difficulties') val),
      coalesce(v_item->'defaultConfig', '{}'::jsonb)
    )
    on conflict (template_id, version) do nothing;

    if not found and not exists (
      select 1 from quiz_private.question_templates t
      where t.template_id = v_item->>'id' and t.version = (v_item->>'version')::integer
        and t.name = v_item->>'name' and t.category_slug = v_item->>'categorySlug' and t.topic_slug = v_item->>'topicSlug'
        and t.subtopic_slug is not distinct from nullif(v_item->>'subtopicSlug', '')
        and to_jsonb(t.grades) = v_item->'grades' and to_jsonb(t.difficulties) = v_item->'difficulties'
    ) then
      raise sqlstate '22023' using message = 'Register metadata changes as a new template version.';
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

create function public.admin_list_templates()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_settings jsonb;
  v_templates jsonb;
begin
  perform admin_private.require_access();

  select jsonb_build_object(
    'auto_approve_generated', auto_approve_generated,
    'max_batch_size', max_batch_size
  ) into v_settings
  from quiz_private.generation_settings where id = 1;

  select coalesce(jsonb_agg(to_jsonb(t) order by t.category_slug, t.topic_slug, t.template_id, t.version desc), '[]'::jsonb)
  into v_templates
  from (
    select
      qt.template_id,
      qt.version,
      qt.name,
      qt.category_slug,
      qt.topic_slug,
      qt.subtopic_slug,
      qt.grades,
      qt.difficulties,
      qt.enabled,
      qt.approval_status,
      qt.approved_by,
      qt.approved_at,
      qt.revocation_reason,
      qt.config,
      qt.updated_at,
      (
        select count(*)::int from quiz_private.question_versions qv
        where qv.template_id = qt.template_id and qv.template_version = qt.version
      ) as generated_count,
      (
        select count(*)::int from quiz_private.question_versions qv
        where qv.template_id = qt.template_id and qv.template_version = qt.version and qv.status = 'approved'
      ) as approved_count,
      (
        select count(distinct u.quiz_id)::int
        from quiz_private.question_versions qv
        join quiz_private.question_quiz_usage u on u.question_id = qv.question_id
        where qv.template_id = qt.template_id and qv.template_version = qt.version
          and u.available_from <= statement_timestamp()
      ) as published_count,
      coalesce((
        select jsonb_agg(to_jsonb(h) order by h.created_at desc, h.id desc)
        from (
          select id, actor_id, action, reason, details, created_at
          from quiz_private.template_audit_history
          where template_id = qt.template_id and version = qt.version
          order by created_at desc, id desc
          limit 10
        ) h
      ), '[]'::jsonb) as audit_history
    from quiz_private.question_templates qt
  ) t;

  return jsonb_build_object('settings', v_settings, 'templates', v_templates);
end;
$$;

create function public.admin_update_template(
  p_template_id text,
  p_version integer,
  p_action text,
  p_config jsonb default null,
  p_reason text default null
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_tpl quiz_private.question_templates%rowtype;
  v_reason text := nullif(quiz_private.bank_text(p_reason), '');
  v_now timestamptz := clock_timestamp();
begin
  perform admin_private.require_access();
  select * into v_tpl
  from quiz_private.question_templates
  where template_id = p_template_id and version = p_version
  for update;

  if not found then
    raise sqlstate 'P0002' using message = 'Template version not found.';
  end if;

  if p_action = 'enable' then
    update quiz_private.question_templates set enabled = true, updated_at = v_now
    where template_id = p_template_id and version = p_version returning * into v_tpl;
    insert into quiz_private.template_audit_history (template_id, version, actor_id, action)
    values (p_template_id, p_version, auth.uid(), 'enabled');
  elsif p_action = 'disable' then
    update quiz_private.question_templates set enabled = false, updated_at = v_now
    where template_id = p_template_id and version = p_version returning * into v_tpl;
    insert into quiz_private.template_audit_history (template_id, version, actor_id, action, reason)
    values (p_template_id, p_version, auth.uid(), 'disabled', v_reason);
  elsif p_action = 'approve' then
    if v_reason is null or char_length(v_reason) > 500 then
      raise sqlstate '22023' using message = 'Record teacher review before approving a template version.';
    end if;
    update quiz_private.question_templates set
      approval_status = 'approved', approved_by = auth.uid(), approved_at = v_now,
      revocation_reason = null, updated_at = v_now
    where template_id = p_template_id and version = p_version returning * into v_tpl;
    insert into quiz_private.template_audit_history (template_id, version, actor_id, action, reason)
    values (p_template_id, p_version, auth.uid(), 'approved', v_reason);
  elsif p_action = 'revoke' then
    if v_reason is null or char_length(v_reason) > 500 then
      raise sqlstate '22023' using message = 'Enter a reason for revoking template approval.';
    end if;
    update quiz_private.question_templates set
      approval_status = 'revoked', approved_by = null, approved_at = null,
      revocation_reason = v_reason, updated_at = v_now
    where template_id = p_template_id and version = p_version returning * into v_tpl;
    insert into quiz_private.template_audit_history (template_id, version, actor_id, action, reason)
    values (p_template_id, p_version, auth.uid(), 'revoked', v_reason);
  elsif p_action = 'save_config' then
    if not quiz_private.valid_generation_config(p_template_id, p_config) then
      raise sqlstate '22023' using message = 'Unsupported template configuration or scale outside 1–10.';
    end if;
    if v_tpl.config = p_config then return to_jsonb(v_tpl); end if;
    update quiz_private.question_templates set config = p_config, updated_at = v_now,
      approval_status = 'draft', approved_by = null, approved_at = null, revocation_reason = null
    where template_id = p_template_id and version = p_version returning * into v_tpl;
    insert into quiz_private.template_audit_history (template_id, version, actor_id, action, details)
    values (p_template_id, p_version, auth.uid(), 'config_updated', p_config);
  else
    raise sqlstate '22023' using message = 'Unsupported template action.';
  end if;

  return to_jsonb(v_tpl);
end;
$$;

create function public.admin_existing_template_fingerprints(
  p_template_id text, p_template_version integer
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform admin_private.require_access();
  select coalesce(jsonb_agg(distinct qv.template_fingerprint), '[]'::jsonb)
  into v_result
  from quiz_private.question_versions qv
  where qv.template_id = p_template_id
    and qv.template_version = p_template_version
    and qv.template_fingerprint is not null;
  return v_result;
end;
$$;

create function public.admin_generation_batches(p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_result jsonb;
begin
  perform admin_private.require_access();
  if p_offset is null or p_offset not between 0 and 1000000 then
    raise sqlstate '22023' using message = 'Page number is out of range.';
  end if;

  select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc, b.id desc), '[]'::jsonb)
  into v_result
  from (
    select id, template_id, template_version, grade_id, difficulty, base_seed,
      requested_count, generated_count, saved_count, duplicate_count, error_count,
      auto_approved, status, created_at, completed_at
    from quiz_private.generation_batches
    order by created_at desc, id desc
    limit 26 offset p_offset
  ) b;

  return v_result;
end;
$$;

create function public.admin_save_generated_batch(
  p_idempotency_key text,
  p_template_id text,
  p_template_version integer,
  p_grade smallint,
  p_difficulty text,
  p_base_seed text,
  p_requested_count integer,
  p_auto_approve boolean,
  p_rows jsonb
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_existing quiz_private.generation_batches%rowtype;
  v_tpl quiz_private.question_templates%rowtype;
  v_settings quiz_private.generation_settings%rowtype;
  v_batch_id uuid;
  v_item jsonb;
  v_category uuid;
  v_topic uuid;
  v_body text;
  v_explanation text;
  v_choices text[];
  v_correct smallint;
  v_seed text;
  v_parameters jsonb;
  v_template_fp text;
  v_hash text;
  v_bank_id uuid;
  v_content_id uuid;
  v_saved integer := 0;
  v_duplicates integer := 0;
  v_errors integer := 0;
  v_target_status text := 'pending_review';
  v_batch_status text;
  v_plan_digest text;
  v_row_template_id text;
  v_row_template_version integer;
begin
  perform admin_private.require_access();

  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) not between 1 and 128 then
    raise sqlstate '22023' using message = 'Invalid generation batch token.';
  end if;

  if p_grade is null or p_grade not in (4,5) or p_difficulty is null
    or p_difficulty not in ('easy','medium','hard') or p_requested_count is null
    or p_requested_count not between 1 and 500 or p_base_seed is null
    or char_length(p_base_seed) not between 1 and 120
    or (p_template_id is null) <> (p_template_version is null) or coalesce(p_auto_approve, false) then
    raise sqlstate '22023' using message = 'Invalid batch metadata. Generated questions require review.';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 1 and p_requested_count then
    raise sqlstate '22023' using message = 'No generated variations provided or selected count exceeds the request.';
  end if;

  v_plan_digest := encode(sha256(convert_to(jsonb_build_array(
    p_template_id, p_template_version, p_grade, p_difficulty, p_base_seed, p_requested_count, p_rows
  )::text, 'UTF8')), 'hex');
  update quiz_private.authoring_lock set id = id where id = 1;
  select * into v_existing from quiz_private.generation_batches
  where idempotency_key = btrim(p_idempotency_key);
  if found then
    if v_existing.creator_id is distinct from auth.uid() or v_existing.plan_digest <> v_plan_digest then
      raise sqlstate '22023' using message = 'Retry the original generation batch and selection.';
    end if;
    return to_jsonb(v_existing);
  end if;

  select * into v_settings from quiz_private.generation_settings where id = 1;
  if p_requested_count > v_settings.max_batch_size then
    raise sqlstate '22023' using message = format('Generated batch exceeds the %s-question limit.', v_settings.max_batch_size);
  end if;

  for v_item in select value from jsonb_array_elements(p_rows) loop
    v_row_template_id := coalesce(v_item->>'template_id', p_template_id);
    v_row_template_version := coalesce((v_item->>'template_version')::integer, p_template_version);
    select * into v_tpl from quiz_private.question_templates
    where template_id = v_row_template_id and version = v_row_template_version for share;
    if not found or not v_tpl.enabled or not (p_grade = any(v_tpl.grades))
      or not (p_difficulty = any(v_tpl.difficulties))
      or (p_template_id is not null and (v_row_template_id <> p_template_id or v_row_template_version <> p_template_version)) then
      raise sqlstate '22023' using message = 'The template version is unavailable for this grade or difficulty.';
    end if;
  end loop;

  insert into quiz_private.generation_batches (
    idempotency_key, plan_digest, creator_id, template_id, template_version, grade_id, difficulty,
    base_seed, requested_count, generated_count, auto_approved, status
  ) values (
    btrim(p_idempotency_key), v_plan_digest, auth.uid(), p_template_id, p_template_version, p_grade, p_difficulty,
    p_base_seed, greatest(1, p_requested_count), jsonb_array_length(p_rows),
    coalesce(p_auto_approve, false), 'completed'
  ) returning id into v_batch_id;

  for v_item in select value from jsonb_array_elements(p_rows) loop
    begin
      v_category := (v_item->>'category_id')::uuid;
      v_topic := (v_item->>'topic_id')::uuid;
      v_body := quiz_private.bank_text(v_item->>'text');
      v_explanation := quiz_private.bank_text(v_item->>'explanation');
      v_correct := (v_item->>'correct')::smallint;
      v_seed := nullif(quiz_private.bank_text(v_item->>'seed'), '');
      v_parameters := case when jsonb_typeof(v_item->'parameters') = 'object' then v_item->'parameters' else null end;
      v_row_template_id := coalesce(v_item->>'template_id', p_template_id);
      v_row_template_version := coalesce((v_item->>'template_version')::integer, p_template_version);
      select * into v_tpl from quiz_private.question_templates
      where template_id = v_row_template_id and version = v_row_template_version;
      v_template_fp := quiz_private.compute_template_fingerprint(v_row_template_id, v_row_template_version, v_parameters);

      select array_agg(quiz_private.bank_text(val) order by pos) into v_choices
      from jsonb_array_elements_text(v_item->'options') with ordinality as item(val, pos);

      if p_grade not in (4, 5) or p_difficulty not in ('easy', 'medium', 'hard')
        or v_body is null or char_length(v_body) not between 1 and 1600 or not quiz_private.has_tamil_letter(v_body)
        or v_explanation is null or char_length(v_explanation) not between 1 and 2000 or not quiz_private.has_tamil_letter(v_explanation)
        or v_correct is null or v_correct not between 1 and 4 or cardinality(v_choices) is distinct from 4
        or v_seed is null or char_length(v_seed) > 200 or v_template_fp is null
        or exists (select 1 from jsonb_array_elements(v_item->'options') item where jsonb_typeof(item) <> 'string')
        or exists (select 1 from unnest(v_choices) val where val is null or char_length(val) not between 1 and 300
          or quiz_private.normalize_tamil(val) = '')
        or (select count(distinct quiz_private.normalize_tamil(val)) from unnest(v_choices) val) <> 4 then
        raise sqlstate '22023' using message = 'Invalid generated question payload.';
      end if;

      perform 1 from quiz_private.question_categories where id = v_category and slug = v_tpl.category_slug and active for share;
      if not found or not exists (
        select 1 from quiz_private.question_topics t
        left join quiz_private.question_topics parent on parent.id = t.parent_id
        where t.id = v_topic and t.category_id = v_category and t.active and p_grade = any(t.grades)
          and coalesce(parent.slug, t.slug) = v_tpl.topic_slug
          and (case when parent.id is not null then t.slug end) is not distinct from v_tpl.subtopic_slug
          and (t.parent_id is null or (parent.active and p_grade = any(parent.grades)))
      ) then
        raise sqlstate '22023' using message = 'Inactive or grade-mismatched category/topic.';
      end if;

      v_hash := quiz_private.compute_question_hash(p_grade, v_body, v_choices, v_correct);

      insert into quiz_private.question_bank (grade_id, normalized_hash, template_fingerprint)
      values (p_grade, v_hash, v_template_fp) returning id into v_bank_id;

      insert into public.questions (grade_id, body) values (p_grade, v_body) returning id into v_content_id;
      insert into public.question_options (question_id, position, body)
      select v_content_id, pos, val from unnest(v_choices) with ordinality as item(val, pos);
      insert into public.question_solutions (question_id, correct_option_id, explanation)
      select v_content_id, id, v_explanation from public.question_options
      where question_id = v_content_id and position = v_correct;

      insert into quiz_private.question_versions (
        question_id, bank_id, grade_id, version, source_type, status, category_id, topic_id, difficulty,
        template_id, template_version, generation_seed, generated_parameters,
        normalized_hash, template_fingerprint, generation_batch_id, creator_id,
        reviewer_id, approved_at
      ) values (
        v_content_id, v_bank_id, p_grade, 1, 'generated', v_target_status, v_category, v_topic, p_difficulty,
        v_row_template_id, v_row_template_version, v_seed, v_parameters,
        v_hash, v_template_fp, v_batch_id, auth.uid(),
        case when v_target_status = 'approved' then auth.uid() else null end,
        case when v_target_status = 'approved' then clock_timestamp() else null end
      );

      insert into quiz_private.question_review_history (
        bank_id, question_id, version, actor_id, action, from_status, to_status, factual_verified
      ) values (
        v_bank_id, v_content_id, 1, auth.uid(),
        case when v_target_status = 'approved' then 'approved' else 'submitted_for_review' end,
        null, v_target_status, v_target_status = 'approved'
      );

      v_saved := v_saved + 1;
    exception
      when unique_violation then
        v_duplicates := v_duplicates + 1;
      when data_exception or integrity_constraint_violation then
        v_errors := v_errors + 1;
    end;
  end loop;

  v_batch_status := case
    when v_saved = 0 then 'failed'
    when v_duplicates = 0 and v_errors = 0 then 'completed'
    else 'partial'
  end;

  update quiz_private.generation_batches set
    saved_count = v_saved,
    duplicate_count = v_duplicates,
    error_count = v_errors,
    status = v_batch_status,
    completed_at = clock_timestamp()
  where id = v_batch_id
  returning * into v_existing;

  return to_jsonb(v_existing);
end;
$$;

revoke all on quiz_private.question_templates, quiz_private.template_audit_history,
  quiz_private.generation_settings, quiz_private.generation_batches
  from public, anon, authenticated, service_role;
revoke all on function
  public.admin_sync_templates(jsonb),
  public.admin_list_templates(),
  public.admin_update_template(text, integer, text, jsonb, text),
  public.admin_existing_template_fingerprints(text, integer),
  public.admin_generation_batches(integer),
  public.admin_save_generated_batch(text, text, integer, smallint, text, text, integer, boolean, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function
  public.admin_sync_templates(jsonb),
  public.admin_list_templates(),
  public.admin_update_template(text, integer, text, jsonb, text),
  public.admin_existing_template_fingerprints(text, integer),
  public.admin_generation_batches(integer),
  public.admin_save_generated_batch(text, text, integer, smallint, text, text, integer, boolean, jsonb)
  to authenticated;

commit;
