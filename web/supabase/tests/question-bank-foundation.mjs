import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';

const path = process.argv[2];
if (!path) throw new Error('Pass the absolute path to web/supabase.');
const foundation = '20261129000100_question_bank_foundation.sql';
const migrations = readdirSync(path + '/migrations')
  .filter(file => file.endsWith('.sql') && file < foundation)
  .sort();
const read = file => readFileSync(path + '/' + file, 'utf8');
let assertions = 0;
function equal(actual, expected) {
  assert.deepEqual(actual, expected);
  assertions++;
}

async function denied(fn, code) {
  await assert.rejects(fn, { code });
  assertions++;
}

// IDs from web/supabase/seed.sql, for Grades 4 and 5 respectively.
const quizzes = ['6784c48f-7167-8ff1-8ce4-24feb2babc17', '7bb204db-c84b-86f0-8596-94378855c281'];
const admin = '10000000-0000-0000-0000-000000000001';
const student = '10000000-0000-0000-0000-000000000002';
const newDraft = '10000000-0000-0000-0000-000000000003';
const newQuestion = '10000000-0000-0000-0000-000000000004';
const replacedQuestion = '10000000-0000-0000-0000-000000000005';
const historicalQuiz = '10000000-0000-0000-0000-000000000006';
const legacyDraft = '10000000-0000-0000-0000-000000000007';

for (const scenario of ['legacy upgrade', 'fresh install']) {
  const db = new PGlite({extensions: {pg_trgm}});
  const execute = sql => db.exec(sql);
  const single = async (sql, params) => {
    const {rows} = await db.query(sql, params);
    return Object.values(rows[0])[0];
  };
  await execute(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, is_sso_user boolean);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    insert into auth.users values
      ('${admin}', 'admin@example.test', now(), false),
      ('${student}', 'student@example.test', now(), false);
  `);
  const run = file => execute(read('migrations/' + file));
  for (const file of migrations) await run(file);
  await execute(`insert into admin_private.members values ('${admin}');`);
  const loadFixture = async () => {
    await execute(read('seed.sql'));
    await execute(`
      update public.daily_quizzes set published_at = statement_timestamp() where id = '${quizzes[0]}';
      update public.daily_quizzes set quiz_date = quiz_private.colombo_date() + 2 where id = '${quizzes[1]}';
      update public.daily_quizzes set published_at = statement_timestamp() where id = '${quizzes[1]}';
      insert into public.daily_quizzes (id, grade_id, quiz_date) values
        ('${historicalQuiz}', 4, quiz_private.colombo_date() - 1),
        ('${legacyDraft}', 4, quiz_private.colombo_date() + 1);
      insert into public.daily_quiz_questions (quiz_id, grade_id, question_id, position)
      select '${historicalQuiz}', grade_id, question_id, position
      from public.daily_quiz_questions where quiz_id = '${quizzes[0]}';
      insert into public.daily_quiz_questions (quiz_id, grade_id, question_id, position)
      select '${legacyDraft}', grade_id, question_id, position
      from public.daily_quiz_questions where quiz_id = '${quizzes[0]}' and position = 1;
      update public.daily_quizzes set published_at = statement_timestamp() - interval '1 day'
      where id = '${historicalQuiz}';
    `);
  };
  const get = 'select public.get_daily_quiz(4::smallint)';
  const submit = 'select public.submit_daily_quiz(4::smallint, $1, $2)';
  const answers = await (async () => {
    if (scenario === 'legacy upgrade') await loadFixture();
    const payload = scenario === 'legacy upgrade' ? await single(get) : null;
    const choice = scenario === 'legacy upgrade' ? await single(`
      select jsonb_object_agg(s.question_id::text, s.correct_option_id::text)
      from public.question_solutions s
      join public.daily_quiz_questions l using (question_id)
      where l.quiz_id = $1
    `, [quizzes[0]]) : {};
    const result = payload ? await single(submit, [quizzes[0], choice]) : null;
    await run(foundation);
    if (scenario === 'fresh install') {
      equal(await single('select count(*)::int from quiz_private.question_versions'), 0);
      await loadFixture();
    } else {
      equal(await single(get), payload);
      equal(await single(submit, [quizzes[0], choice]), result);
      equal(result.percentage, 100);
    }
    return choice;
  })();
  equal(await single('select count(*)::int from quiz_private.question_bank'), 40);
  equal(await single("select count(*)::int from quiz_private.question_versions where source_type = 'legacy' and status = 'draft' and bank_id = question_id and version = 1"), 40);
  equal(await single('select count(*)::int from quiz_private.question_quiz_usage where available_from <= now()'), 40);
  equal(await single('select count(*)::int from quiz_private.question_quiz_usage where available_from > now()'), 20);
  equal(await single('select count(*)::int from quiz_private.question_quiz_usage where available_from is null'), 1);
  equal(await single('select public.get_daily_quiz(5::smallint)'), null);
  await denied(() => execute(`update public.questions set body = 'changed' where id in
    (select question_id from public.daily_quiz_questions where quiz_id = '${quizzes[0]}');`), 'P0001');
  await execute(`
    insert into public.daily_quizzes (id, grade_id, quiz_date) values ('${newDraft}', 4, quiz_private.colombo_date() + 3);
    insert into public.questions (id, grade_id, body) values
      ('${newQuestion}', 4, 'தமிழ் வினா'), ('${replacedQuestion}', 4, 'புதிய வினா');
    insert into public.daily_quiz_questions values ('${newDraft}', 4, '${newQuestion}', 1);
    update public.daily_quiz_questions set question_id = '${replacedQuestion}' where quiz_id = '${newDraft}';
  `);
  equal(await single('select count(*)::int from quiz_private.question_versions where question_id in ($1, $2)', [newQuestion, replacedQuestion]), 2);
  equal(await single('select question_id from quiz_private.question_quiz_usage where quiz_id = $1', [newDraft]), replacedQuestion);
  equal(await single('select available_from from quiz_private.question_quiz_usage where quiz_id = $1', [newDraft]), null);
  await denied(() => execute(`insert into quiz_private.question_versions
    (question_id, bank_id, grade_id, version, source_type) values (gen_random_uuid(), '${newQuestion}', 5, 2, 'manual')`), '23503');
  for (const role of ['anon', 'authenticated', 'service_role']) {
    await execute('set role ' + role);
    for (const relation of ['question_bank', 'question_versions', 'question_quiz_usage']) {
      await denied(() => single('select count(*) from quiz_private.' + relation), '42501');
    }
    await denied(() => single('select quiz_private.register_legacy_quiz_question()'), '42501');
    if (role !== 'service_role') {
      const served = await single(get);
      equal(served.questions.length, 20);
      equal(Object.keys(served.questions[0]).sort(), ['id','imageAlt','imageUrl','options','text']);
      equal(Object.keys(served.questions[0].options[0]).sort(), ['id','text']);
    }
    await execute('reset role');
  }
  await execute(`
    insert into math_private.sets (id, grade, day_number) values ('G4-D1', 4, 1);
    insert into math_private.questions
    select 'G4-D1-Q' || lpad(n::text, 2, '0'), 'G4-D1', n, 'தமிழ் வினா', array['1','2','3','4'],
      1, 'தமிழ் விளக்கம்', 'arithmetic', array[1] from generate_series(1, 25) n;
    update math_private.sets set exercise_date = math_private.colombo_date() where id = 'G4-D1';
    set role authenticated;
    select set_config('request.jwt.claim.sub', '${student}', false);
  `);
  equal(await single('select public.admin_has_access()'), false);
  await denied(() => single('select public.admin_overview()'), '42501');
  await execute(`select set_config('request.jwt.claim.sub', '${admin}', false)`);
  equal(await single('select public.admin_has_access()'), true);
  equal(await single(`select public.admin_save_student(null, 'student@example.test', 4::smallint, 'Student')`), student);
  equal((await single('select public.admin_student($1)', [student])).name, 'Student');
  equal(await single(`select public.admin_save_student('${student}', null, 4::smallint, 'New name')`), student);
  await execute(`select set_config('request.jwt.claim.sub', '${student}', false)`);
  equal((await single('select public.math_dashboard()')).exercise.questions.length, 25);
  const saved = await single(`select public.math_save('G4-D1', '{"G4-D1-Q01":1}')`);
  const marked = await single(`select public.math_submit('G4-D1', $1)`, [saved.revision]);
  equal(marked.result.marks, 4);
  equal((await single("select public.math_result('G4-D1')")).marks, 4);
  await execute(`select set_config('request.jwt.claim.sub', '${admin}', false)`);
  equal((await single('select public.admin_student($1)', [student])).attempts.length, 1);
  await execute('reset role');
  await execute('create extension pg_trgm');
  equal(await single("select count(*)::int from pg_extension where extname = 'pg_trgm'"), 1);
  const quizBeforeRollback = await single(get);
  const resultBeforeRollback = await single(submit, [quizzes[0], answers]);
  const snapshotCounts = await single(`select jsonb_build_array(
    (select count(*) from public.questions), (select count(*) from public.question_options),
    (select count(*) from public.question_solutions), (select count(*) from public.daily_quizzes),
    (select count(*) from public.daily_quiz_questions), (select count(*) from public.student_profiles),
    (select count(*) from math_private.attempts))`);
  await execute(`
    begin;
    drop trigger register_legacy_quiz_question on public.daily_quiz_questions;
    drop function quiz_private.register_legacy_quiz_question();
    drop view quiz_private.question_quiz_usage;
    drop table quiz_private.question_versions;
    drop table quiz_private.question_bank;
    commit;
  `);
  equal(await single(get), quizBeforeRollback);
  equal(await single(submit, [quizzes[0], answers]), resultBeforeRollback);
  equal(await single(`select jsonb_build_array(
    (select count(*) from public.questions), (select count(*) from public.question_options),
    (select count(*) from public.question_solutions), (select count(*) from public.daily_quizzes),
    (select count(*) from public.daily_quiz_questions), (select count(*) from public.student_profiles),
    (select count(*) from math_private.attempts))`), snapshotCounts);
  await run(foundation);
  equal(await single('select count(*)::int from quiz_private.question_versions'), 42);
  equal(await single(get), quizBeforeRollback);
  console.log(scenario + ' passed on ' + await single('show server_version'));
  await db.close();
}
console.log(assertions + ' assertions passed');
