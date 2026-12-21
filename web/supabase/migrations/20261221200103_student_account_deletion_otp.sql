create table if not exists quiz_private.student_account_deletion_challenges (
  user_id uuid primary key references auth.users(id) on delete cascade,
  challenge_id uuid not null unique,
  original_session_id uuid not null,
  requested_at timestamptz not null
);

alter table quiz_private.student_account_deletion_challenges enable row level security;
revoke all on table quiz_private.student_account_deletion_challenges from public, anon, authenticated, service_role;

create or replace function public.begin_student_account_deletion(expected_user_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  student_id uuid := auth.uid();
  active_session uuid := nullif(auth.jwt()->>'session_id', '')::uuid;
  new_challenge uuid := gen_random_uuid();
begin
  if student_id is null or student_id is distinct from expected_user_id then
    raise insufficient_privilege using message = 'Student sign-in required';
  end if;
  if not exists (
    select 1 from auth.sessions s join auth.users u on u.id = s.user_id
    where s.id = active_session and u.id = student_id
      and (s.not_after is null or s.not_after > now())
      and u.phone_confirmed_at is not null and u.phone ~ '^\+?947[0-9]{8}$'
  ) then
    raise insufficient_privilege using message = 'Verified student session required';
  end if;
  insert into quiz_private.student_account_deletion_challenges (user_id, challenge_id, original_session_id, requested_at)
  values (student_id, new_challenge, active_session, clock_timestamp())
  on conflict (user_id) do update set challenge_id = excluded.challenge_id,
    original_session_id = excluded.original_session_id, requested_at = excluded.requested_at;
  return new_challenge;
end;
$$;

create or replace function public.delete_my_student_account_with_otp(expected_user_id uuid, deletion_challenge_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  student_id uuid := auth.uid();
  active_session uuid := nullif(auth.jwt()->>'session_id', '')::uuid;
  challenge quiz_private.student_account_deletion_challenges%rowtype;
begin
  if student_id is null or student_id is distinct from expected_user_id then
    raise insufficient_privilege using message = 'Student sign-in required';
  end if;
  if not exists (select 1 from auth.users where id = student_id) then return; end if;

  select * into challenge from quiz_private.student_account_deletion_challenges c
  where c.user_id = student_id and c.challenge_id = deletion_challenge_id for update;
  if not found or challenge.requested_at < now() - interval '10 minutes'
    or active_session is not distinct from challenge.original_session_id then
    raise insufficient_privilege using message = 'Fresh deletion verification required';
  end if;
  if not exists (
    select 1 from auth.sessions s where s.id = active_session and s.user_id = student_id
      and s.created_at >= challenge.requested_at and (s.not_after is null or s.not_after > now())
  ) or not exists (
    select 1 from jsonb_array_elements(
      case when jsonb_typeof(auth.jwt()->'amr') = 'array' then auth.jwt()->'amr' else '[]'::jsonb end
    ) as proof(value)
    where proof.value->>'method' = 'otp'
      and case when jsonb_typeof(proof.value->'timestamp') = 'number'
        then (proof.value->>'timestamp')::numeric >= floor(extract(epoch from challenge.requested_at))
        else false end
  ) then
    raise insufficient_privilege using message = 'Fresh OTP student session required';
  end if;

  perform public.delete_my_student_account(expected_user_id);
end;
$$;

revoke all on function public.begin_student_account_deletion(uuid) from public, anon, authenticated, service_role;
revoke all on function public.delete_my_student_account_with_otp(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.begin_student_account_deletion(uuid) to authenticated;
grant execute on function public.delete_my_student_account_with_otp(uuid, uuid) to authenticated;
