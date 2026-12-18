begin;

create table public.scholarship_classes (
  id uuid primary key default gen_random_uuid(),
  grade smallint not null check (grade in (4, 5)),
  name text not null check (char_length(btrim(name)) between 1 and 120)
);

create unique index scholarship_classes_grade_name
  on public.scholarship_classes (grade, lower(name));

create table public.class_recordings (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.scholarship_classes (id),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  recorded_on date not null check (recorded_on between date '0001-01-01' and date '9999-12-31'),
  youtube_video_id text not null check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  created_at timestamptz not null default now(),
  unique (class_id, youtube_video_id)
);

create index class_recordings_class_date
  on public.class_recordings (class_id, recorded_on desc, created_at desc);

create function public.class_recordings_student_has_access()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users
    where id = auth.uid() and phone <> '' and phone_confirmed_at is not null
  );
$$;

revoke all on function public.class_recordings_student_has_access() from public, anon, authenticated;
grant execute on function public.class_recordings_student_has_access() to authenticated;

alter table public.scholarship_classes enable row level security;
alter table public.class_recordings enable row level security;

revoke all on public.scholarship_classes, public.class_recordings from public, anon, authenticated;
grant select, insert on public.scholarship_classes, public.class_recordings to authenticated;

-- The app's selected grade is stored locally and students can switch grades there.
-- Access requires verified sign-in; grade determines which classes the clients show.
create policy "Verified students and admins can read classes"
  on public.scholarship_classes for select to authenticated
  using ((select public.class_recordings_student_has_access()) or (select public.admin_has_access()));

create policy "Verified students and admins can read recordings"
  on public.class_recordings for select to authenticated
  using ((select public.class_recordings_student_has_access()) or (select public.admin_has_access()));

create policy "Admins can create classes"
  on public.scholarship_classes for insert to authenticated
  with check ((select public.admin_has_access()));

create policy "Admins can add recordings"
  on public.class_recordings for insert to authenticated
  with check ((select public.admin_has_access()));

commit;
