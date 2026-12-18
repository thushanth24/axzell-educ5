// Offline integration only. This harness creates its own PostgreSQL and never reads a service URL.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';

const root = process.argv[2];
const db = new PGlite({ extensions: { pg_trgm } });
const a = '10000000-0000-0000-0000-000000000001';
const b = '10000000-0000-0000-0000-000000000002';
const admin = '10000000-0000-0000-0000-000000000003';
const unverified = '10000000-0000-0000-0000-000000000004';
const value = async sql => Object.values((await db.query(sql)).rows[0])[0];
const deny = sql => assert.rejects(db.query(sql), { code: '42501' });
const login = id => db.exec(`reset role; set role authenticated;
  set request.jwt.claims = '{"sub":"${id}","phone":"fixture"}';`);
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz,
      is_sso_user boolean, phone text, phone_confirmed_at timestamptz, raw_user_meta_data jsonb);
    create table auth.sessions(id uuid primary key,user_id uuid references auth.users on delete cascade,not_after timestamptz);
    create function auth.jwt() returns jsonb language sql stable as
      $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    grant usage on schema auth to anon,authenticated;
  `);
  for (const file of readdirSync(join(root,'migrations')).filter(f => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(root,'migrations',file),'utf8'));
  }
  await db.exec(readFileSync(join(root,'tests/student-account-deletion.sql'),'utf8'));
  await db.exec(`
    insert into auth.users(id,phone,phone_confirmed_at) values
      ('${a}','fixture-a',now()),('${b}','fixture-b',now()),('${admin}',null,null),('${unverified}',null,null);
    insert into admin_private.members values ('${admin}');
    insert into public.student_profiles(user_id,grade) values ('${b}',5);
    insert into math_private.sets values ('G5-D1',5,1,null);
    insert into math_private.questions
      select 'G5-D1-Q'||lpad(n::text,2,'0'),'G5-D1',n,'fixture',array['A','B','C','D'],1,
        'fixture','fixture',array[1] from generate_series(1,25) n;
    update math_private.sets set exercise_date=current_date where id='G5-D1';
    insert into math_private.attempts(student_id,exercise_date,set_id,submitted_at,result)
      values ('${b}',current_date,'G5-D1',now(),'{"marks":5}');
    insert into public.scholarship_student_grades values ('${b}',5);
    set role anon;
  `);
  await deny('select * from public.class_recordings');
  await deny('select * from public.scholarship_student_grades');
  await deny('select public.admin_overview()');
  await deny("select public.math_result('G5-D1')");
  assert.equal(await value('select public.get_daily_quiz(4::smallint)'), null);
  await login(admin);
  assert.equal(await value('select public.admin_has_access()'), true);
  await db.exec(`insert into public.scholarship_classes(grade,name) values(5,'fixture');
    insert into public.class_recordings(class_id,title,recorded_on,youtube_video_id)
      select id,'fixture',current_date,'M7lc1UVf-VE' from public.scholarship_classes;`);
  await login(unverified);
  assert.equal(await value('select count(*)::int from public.class_recordings'), 0);
  await login(a);
  await deny('select public.admin_overview()');
  await deny('select * from public.student_profiles');
  await deny('select * from quiz_private.quiz_submission_events');
  await deny("insert into public.scholarship_classes(grade,name) values (4,'denied')");
  await deny(`insert into public.scholarship_student_grades values ('${admin}',4)`);
  await db.exec(`insert into public.scholarship_student_grades values ('${a}',4)`);
  assert.equal(await value('select count(*)::int from public.scholarship_student_grades'),1);
  assert.equal(await value('select grade from public.scholarship_student_grades'),4);
  assert.equal(await value("select public.math_result('G5-D1')"),null);
  assert.equal(await value('select count(*)::int from public.class_recordings'),1);
  await login(b);
  assert.equal(await value('select grade from public.scholarship_student_grades'),5);
  assert.deepEqual(await value("select public.math_result('G5-D1')"),{marks:5});
  console.log('Local role, data isolation, recording access and account deletion checks passed');
} finally {
  await db.close();
}
