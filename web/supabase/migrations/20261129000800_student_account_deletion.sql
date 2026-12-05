begin;

create or replace function public.delete_my_student_account(expected_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  student_id uuid := auth.uid();
  session_id uuid := nullif(auth.jwt()->>'session_id', '')::uuid;
begin
  if student_id is null or student_id is distinct from expected_user_id then
    raise insufficient_privilege using message = 'Student sign-in required';
  end if;

  -- An authenticated retry can complete local cleanup after a successful delete.
  if not exists (select 1 from auth.users where id = student_id) then
    return;
  end if;

  if not exists (
    select 1 from auth.sessions s
    where s.id = session_id and s.user_id = student_id
      and (s.not_after is null or s.not_after > now())
  ) then
    raise insufficient_privilege using message = 'Active session required';
  end if;

  delete from auth.users u
  where u.id = student_id
    and u.phone_confirmed_at is not null
    and u.phone ~ '^\+?947[0-9]{8}$';

  if not found and exists (select 1 from auth.users where id = student_id) then
    raise insufficient_privilege using message = 'Verified student phone required';
  end if;
end;
$$;

revoke all on function public.delete_my_student_account(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_my_student_account(uuid) to authenticated;

commit;
