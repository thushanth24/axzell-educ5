begin;

do $$
declare
  student_id uuid := gen_random_uuid();
  other_id uuid := gen_random_uuid();
  current_session uuid := gen_random_uuid();
  fixture_phone text;
begin
  select candidate into fixture_phone
  from (select '947' || lpad(n::text, 8, '0') as candidate from generate_series(710, 730) n) fixtures
  where not exists (select from auth.users where phone = candidate)
  limit 1;

  insert into auth.users (id, phone, phone_confirmed_at)
  values (student_id, fixture_phone, now()), (other_id, null, null);
  insert into auth.sessions (id, user_id) values (current_session, student_id);
  insert into public.student_profiles (user_id, grade, display_name) values (student_id, 4, 'Deletion fixture');

  if has_function_privilege('anon', 'public.delete_my_student_account(uuid)', 'EXECUTE') then
    raise exception 'Anonymous clients must not be allowed to delete accounts';
  end if;

  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', student_id, 'session_id', gen_random_uuid()
  )::text, true);
  set local role authenticated;
  begin
    perform public.delete_my_student_account(student_id);
    raise exception 'An inactive session was allowed to delete its account';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', student_id, 'session_id', current_session
  )::text, true);
  begin
    perform public.delete_my_student_account(other_id);
    raise exception 'A student was allowed to delete another account';
  exception when insufficient_privilege then null;
  end;

  perform public.delete_my_student_account(student_id);
  perform public.delete_my_student_account(student_id);
  reset role;

  if exists (select from auth.users where id = student_id)
     or exists (select from auth.sessions where id = current_session)
     or exists (select from public.student_profiles where user_id = student_id)
     or not exists (select from auth.users where id = other_id) then
    raise exception 'Auth user, session, or profile deletion behaved unexpectedly';
  end if;
end;
$$;

rollback;
