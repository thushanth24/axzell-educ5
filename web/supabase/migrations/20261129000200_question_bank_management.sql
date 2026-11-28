begin;

create table quiz_private.question_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 64),
  name_ta text not null check (char_length(btrim(name_ta)) between 1 and 120),
  active boolean not null default true,
  updated_at timestamptz not null default statement_timestamp()
);

create table quiz_private.question_topics (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references quiz_private.question_categories(id),
  parent_id uuid,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 64),
  name_ta text not null check (char_length(btrim(name_ta)) between 1 and 120),
  grades smallint[] not null check (grades in (array[4]::smallint[], array[5]::smallint[], array[4,5]::smallint[])),
  active boolean not null default true,
  updated_at timestamptz not null default statement_timestamp(),
  unique (id, category_id),
  unique (category_id, slug),
  foreign key (parent_id, category_id) references quiz_private.question_topics(id, category_id),
  check (parent_id is distinct from id)
);

alter table quiz_private.question_versions
  add column language text not null default 'ta' check (language = 'ta'),
  add column category_id uuid references quiz_private.question_categories(id),
  add column topic_id uuid,
  add column difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  add column source_reference text check (char_length(source_reference) between 1 and 500),
  add column source_permission text check (char_length(source_permission) between 1 and 500),
  add column template_id text,
  add column template_version integer check (template_version > 0),
  add column generation_seed text,
  add column generated_parameters jsonb check (jsonb_typeof(generated_parameters) = 'object'),
  add column normalized_hash text,
  add column creator_id uuid references auth.users(id) on delete set null,
  add column reviewer_id uuid references auth.users(id) on delete set null,
  add column approved_at timestamptz,
  add column updated_at timestamptz,
  add foreign key (topic_id, category_id) references quiz_private.question_topics(id, category_id),
  add check (topic_id is null or category_id is not null);

create index question_topics_parent_idx on quiz_private.question_topics(parent_id, category_id);
create index question_versions_category_idx on quiz_private.question_versions(category_id, topic_id);
create index question_versions_topic_idx on quiz_private.question_versions(topic_id);
create index question_versions_creator_idx on quiz_private.question_versions(creator_id);
create index question_versions_reviewer_idx on quiz_private.question_versions(reviewer_id);
create index question_bank_grade_idx on quiz_private.question_bank(grade_id, registered_at, id);

alter table quiz_private.question_categories enable row level security;
alter table quiz_private.question_topics enable row level security;

insert into quiz_private.question_categories (slug, name_ta) values
  ('mathematics', 'கணிதம்'),
  ('logical-reasoning', 'நுண்ணறிவும் தர்க்கச் சிந்தனையும்'),
  ('environment', 'சுற்றாடல்'),
  ('tamil-language', 'தமிழ் மொழி'),
  ('general-knowledge', 'பொது அறிவு');

-- Starter taxonomy for teacher review against the scholarship syllabus.
insert into quiz_private.question_topics (category_id, slug, name_ta, grades)
select c.id, seed.slug, seed.name_ta, array[4,5]::smallint[]
from (values
  ('mathematics', 'arithmetic', 'அடிப்படைக் கணிதச் செயல்கள்'),
  ('mathematics', 'money', 'பணம்'),
  ('mathematics', 'measurement', 'அளவீடு'),
  ('logical-reasoning', 'patterns', 'வடிவமைப்புகளும் தொடர்களும்'),
  ('logical-reasoning', 'directions', 'திசைகள்'),
  ('environment', 'plants-and-animals', 'தாவரங்களும் விலங்குகளும்'),
  ('environment', 'weather', 'வானிலை'),
  ('tamil-language', 'grammar', 'இலக்கணம்'),
  ('tamil-language', 'vocabulary', 'சொற்களஞ்சியம்'),
  ('general-knowledge', 'sri-lanka', 'இலங்கை'),
  ('general-knowledge', 'community', 'சமூகம்')
) as seed(category, slug, name_ta)
join quiz_private.question_categories c on c.slug = seed.category;

insert into quiz_private.question_topics (category_id, parent_id, slug, name_ta, grades)
select category_id, id, 'length', 'நீளம்', array[4,5]::smallint[]
from quiz_private.question_topics where slug = 'measurement';

create function quiz_private.bank_text(p_text text)
returns text language sql immutable strict set search_path = ''
as $$ select normalize(regexp_replace(p_text, '^\s+|\s+$', '', 'g'), NFC) $$;

create function quiz_private.has_tamil_letter(p_text text)
returns boolean language sql immutable strict set search_path = ''
as $$ select p_text collate pg_catalog."C" ~ '[ஃஅ-ஔக-ஹ]' $$;

create view quiz_private.current_bank_questions with (security_invoker = true) as
select b.registered_at as created_at, v.*,
  coalesce(v.updated_at, v.registered_at) as revision_at,
  q.body, q.image_url, q.image_alt,
  c.slug as category_slug, c.name_ta as category_name,
  coalesce(parent.slug, t.slug) as topic_slug, coalesce(parent.name_ta, t.name_ta) as topic_name,
  case when parent.id is not null then t.slug end as subtopic_slug,
  case when parent.id is not null then t.name_ta end as subtopic_name
from quiz_private.question_bank b
join lateral (
  select * from quiz_private.question_versions v where v.bank_id = b.id order by v.version desc limit 1
) v on true
join public.questions q on q.id = v.question_id
left join quiz_private.question_categories c on c.id = v.category_id
left join quiz_private.question_topics t on t.id = v.topic_id
left join quiz_private.question_topics parent on parent.id = t.parent_id;

create function public.admin_bank_taxonomy()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform admin_private.require_access();
  return jsonb_build_object(
    'categories', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.name_ta, c.id) from quiz_private.question_categories c
    ), '[]'::jsonb),
    'topics', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.name_ta, t.id) from quiz_private.question_topics t
    ), '[]'::jsonb)
  );
end;
$$;

create function public.admin_save_bank_category(
  p_id uuid, p_slug text, p_name text, p_active boolean, p_expected timestamptz
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  target uuid;
  label text := quiz_private.bank_text(p_name);
begin
  perform admin_private.require_access();
  if label is null or char_length(label) not between 1 and 120
    or not quiz_private.has_tamil_letter(label) or p_active is null then
    raise sqlstate '22023' using message = 'Enter a Tamil category name.';
  end if;
  if p_id is null then
    if p_slug is null or char_length(p_slug) > 64 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
      raise sqlstate '22023' using message = 'Use a lowercase category slug with letters, numbers and single hyphens.';
    end if;
    insert into quiz_private.question_categories (slug, name_ta, active)
    values (p_slug, label, p_active) returning id into target;
  else
    update quiz_private.question_categories set name_ta = label, active = p_active, updated_at = clock_timestamp()
    where id = p_id and updated_at = p_expected returning id into target;
    if not found then raise sqlstate '40001' using message = 'This category changed. Reload before saving.'; end if;
  end if;
  return target;
end;
$$;

create function public.admin_save_bank_topic(
  p_id uuid, p_category uuid, p_parent uuid, p_slug text, p_name text,
  p_grades smallint[], p_active boolean, p_expected timestamptz
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  target uuid;
  label text := quiz_private.bank_text(p_name);
  existing quiz_private.question_topics%rowtype;
begin
  perform admin_private.require_access();
  if label is null or char_length(label) not between 1 and 120 or not quiz_private.has_tamil_letter(label)
    or p_active is null or p_grades is null
    or p_grades not in (array[4]::smallint[], array[5]::smallint[], array[4,5]::smallint[]) then
    raise sqlstate '22023' using message = 'Enter a Tamil topic name and select at least one grade.';
  end if;

  if p_id is not null then
    select * into existing from quiz_private.question_topics where id = p_id;
    if not found then raise sqlstate 'P0002' using message = 'Topic unavailable.'; end if;
    p_category := existing.category_id;
    p_parent := existing.parent_id;
  end if;

  -- Serialize taxonomy changes and question assignment for the category.
  perform 1 from quiz_private.question_categories where id = p_category for update;
  if not found then raise sqlstate '22023' using message = 'Choose a valid category.'; end if;
  if p_parent is not null and not exists (
    select 1 from quiz_private.question_topics
    where id = p_parent and category_id = p_category and parent_id is null and grades @> p_grades
  ) then
    raise sqlstate '22023' using message = 'Choose a parent topic in the category that supports every selected grade.';
  end if;
  if exists (select 1 from quiz_private.question_topics where parent_id = p_id and not (grades <@ p_grades)) then
    raise sqlstate '22023' using message = 'Update subtopic grades before removing a grade from this parent topic.';
  end if;

  if p_id is null then
    if p_slug is null or char_length(p_slug) > 64 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
      raise sqlstate '22023' using message = 'Use a lowercase topic slug with letters, numbers and single hyphens.';
    end if;
    insert into quiz_private.question_topics (category_id, parent_id, slug, name_ta, grades, active)
    values (p_category, p_parent, p_slug, label, p_grades, p_active) returning id into target;
  else
    update quiz_private.question_topics set name_ta = label, grades = p_grades, active = p_active, updated_at = clock_timestamp()
    where id = p_id and updated_at = p_expected returning id into target;
    if not found then raise sqlstate '40001' using message = 'This topic changed. Reload before saving.'; end if;
  end if;
  return target;
end;
$$;

create function quiz_private.bank_question_payload(p_row quiz_private.current_bank_questions)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_row.bank_id, 'version_id', p_row.question_id, 'version', p_row.version,
    'grade', p_row.grade_id, 'language', p_row.language, 'status', p_row.status,
    'text', p_row.body, 'options', choices.items, 'correct', correct.position,
    'explanation', s.explanation, 'image_url', p_row.image_url, 'image_alt', p_row.image_alt,
    'youtube_id', s.youtube_id, 'difficulty', p_row.difficulty,
    'category_id', p_row.category_id, 'category', p_row.category_slug, 'category_name', p_row.category_name,
    'topic_id', p_row.topic_id, 'topic', p_row.topic_slug, 'topic_name', p_row.topic_name,
    'subtopic', p_row.subtopic_slug, 'subtopic_name', p_row.subtopic_name,
    'source', p_row.source_type, 'source_reference', p_row.source_reference, 'source_permission', p_row.source_permission,
    'template_id', p_row.template_id, 'template_version', p_row.template_version, 'seed', p_row.generation_seed,
    'parameters', p_row.generated_parameters, 'normalized_hash', p_row.normalized_hash,
    'creator_id', p_row.creator_id, 'reviewer_id', p_row.reviewer_id, 'approved_at', p_row.approved_at,
    'created_at', p_row.created_at, 'updated_at', p_row.revision_at
  )
  from (
    select jsonb_agg(o.body order by slot.position) as items
    from generate_series(1, 4) slot(position)
    left join public.question_options o on o.question_id = p_row.question_id and o.position = slot.position
  ) choices
  left join public.question_solutions s on s.question_id = p_row.question_id
  left join public.question_options correct on correct.id = s.correct_option_id;
$$;

create function public.admin_bank_questions(
  p_grade smallint, p_search text, p_category uuid, p_topic uuid, p_difficulty text,
  p_status text, p_source text, p_usage text, p_sort text, p_offset integer,
  p_export boolean default false
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  result jsonb;
  search_text text := quiz_private.bank_text(p_search);
begin
  perform admin_private.require_access();
  if coalesce(char_length(search_text), 0) > 160
    or p_offset is null or p_offset not between 0 and 1000000 then
    raise sqlstate '22023' using message = 'Search text or page number is out of range.';
  end if;
  select coalesce(jsonb_agg(
    case when p_export then quiz_private.bank_question_payload(q)
      else jsonb_build_object(
        'id', q.bank_id, 'grade', q.grade_id, 'text', left(q.body, 170),
        'category_name', q.category_name, 'topic_name', q.topic_name, 'subtopic_name', q.subtopic_name,
        'difficulty', q.difficulty, 'status', q.status, 'source', q.source_type, 'updated_at', q.revision_at
      )
    end
    order by case when p_sort = 'oldest' then q.revision_at end asc,
      case when p_sort = 'question' then q.body end asc, q.revision_at desc, q.bank_id
  ), '[]'::jsonb) into result
  from (
    select q.*
    from quiz_private.current_bank_questions q
    where (p_grade is null or q.grade_id = p_grade)
      and (coalesce(search_text, '') = '' or strpos(normalize(q.body, NFC), search_text) > 0)
      and (p_category is null or q.category_id = p_category)
      and (p_topic is null or q.topic_id = p_topic or exists (
        select 1 from quiz_private.question_topics where id = q.topic_id and parent_id = p_topic
      ))
      and (p_difficulty is null or q.difficulty = p_difficulty)
      and (p_status is null or q.status = p_status)
      and (p_source is null or q.source_type = p_source)
      and (p_usage is null or case p_usage
        when 'unused' then not exists (
          select 1 from quiz_private.question_quiz_usage u where u.bank_id = q.bank_id and u.available_from is not null
        )
        when 'published' then exists (
          select 1 from quiz_private.question_quiz_usage u
          where u.bank_id = q.bank_id and u.available_from <= statement_timestamp()
        )
        when 'scheduled' then exists (
          select 1 from quiz_private.question_quiz_usage u
          where u.bank_id = q.bank_id and u.available_from > statement_timestamp()
        )
        else false end)
    order by case when p_sort = 'oldest' then q.revision_at end asc,
      case when p_sort = 'question' then q.body end asc, q.revision_at desc, q.bank_id
    limit case when p_export then 25 else 26 end offset p_offset
  ) q;
  return result;
end;
$$;

create function public.admin_bank_question(p_id uuid, p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  result jsonb;
begin
  perform admin_private.require_access();
  if p_offset is null or p_offset not between 0 and 1000000 then
    raise sqlstate '22023' using message = 'Usage page number is out of range.';
  end if;
  select quiz_private.bank_question_payload(q) || (
    select jsonb_build_object(
      'published_count', count(*) filter (where u.available_from <= statement_timestamp()),
      'last_published_date', max(u.quiz_date) filter (where u.available_from <= statement_timestamp()),
      'scheduled_count', count(*) filter (where u.available_from > statement_timestamp())
    ) from quiz_private.question_quiz_usage u where u.bank_id = q.bank_id
  ) || jsonb_build_object('usage', coalesce((
    select jsonb_agg(to_jsonb(u) order by u.quiz_date desc, u.quiz_id)
    from (
      select u.quiz_id, u.grade_id, u.quiz_date, u.position,
        case when u.available_from is null then 'draft'
             when u.available_from > statement_timestamp() then 'scheduled' else 'published' end as state
      from quiz_private.question_quiz_usage u where u.bank_id = q.bank_id
      order by u.quiz_date desc, u.quiz_id limit 26 offset p_offset
    ) u
  ), '[]'::jsonb))
  into result from quiz_private.current_bank_questions q where q.bank_id = p_id;
  return result;
end;
$$;

create function public.admin_save_bank_question(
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
    or (select count(distinct value) from unnest(choices) value) <> 4 then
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

  if target is null then
    insert into quiz_private.question_bank (grade_id) values (p_grade) returning id into target;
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
    source_reference, source_permission, creator_id
  ) values (
    content_id, target, p_grade, next_version, 'manual', p_category, p_topic, p_difficulty,
    source_reference, source_permission, auth.uid()
  );
  return target;
end;
$$;

create function public.admin_archive_bank_question(
  p_id uuid, p_expected_version uuid, p_expected_at timestamptz, p_archive boolean
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  current_version quiz_private.current_bank_questions%rowtype;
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
  update quiz_private.question_versions set
    status = case when p_archive then 'archived' else 'draft' end, updated_at = clock_timestamp(),
    reviewer_id = null, approved_at = null
  where question_id = current_version.question_id;
  return p_id;
end;
$$;

revoke all on quiz_private.question_categories, quiz_private.question_topics, quiz_private.current_bank_questions
  from public, anon, authenticated, service_role;
revoke all on function quiz_private.bank_text(text), quiz_private.has_tamil_letter(text),
  quiz_private.bank_question_payload(quiz_private.current_bank_questions)
  from public, anon, authenticated, service_role;
revoke all on function public.admin_bank_taxonomy(),
  public.admin_save_bank_category(uuid, text, text, boolean, timestamptz),
  public.admin_save_bank_topic(uuid, uuid, uuid, text, text, smallint[], boolean, timestamptz),
  public.admin_bank_questions(smallint, text, uuid, uuid, text, text, text, text, text, integer, boolean),
  public.admin_bank_question(uuid, integer),
  public.admin_save_bank_question(uuid, uuid, timestamptz, smallint, uuid, uuid, text, text, text[], smallint, text, text, text, text, text, text),
  public.admin_archive_bank_question(uuid, uuid, timestamptz, boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_bank_taxonomy(),
  public.admin_save_bank_category(uuid, text, text, boolean, timestamptz),
  public.admin_save_bank_topic(uuid, uuid, uuid, text, text, smallint[], boolean, timestamptz),
  public.admin_bank_questions(smallint, text, uuid, uuid, text, text, text, text, text, integer, boolean),
  public.admin_bank_question(uuid, integer),
  public.admin_save_bank_question(uuid, uuid, timestamptz, smallint, uuid, uuid, text, text, text[], smallint, text, text, text, text, text, text),
  public.admin_archive_bank_question(uuid, uuid, timestamptz, boolean)
  to authenticated;

commit;
