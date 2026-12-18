import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const directory = process.argv[2];
if (!directory) throw new Error("Pass the absolute path to web/supabase.");
const migrationDirectory = join(directory, "migrations");
const admin = "10000000-0000-0000-0000-000000000001";
const nonAdmin = "10000000-0000-0000-0000-000000000002";
const legacyQuiz = "6784c48f-7167-8ff1-8ce4-24feb2babc17";
const db = new PGlite({ extensions: { pg_trgm } });
let assertions = 0;

function check(actual, expected) {
  assert.deepEqual(actual, expected);
  assertions++;
}

function ok(condition, message) {
  assert.ok(condition, message);
  assertions++;
}

async function rejects(operation, code) {
  await assert.rejects(operation, { code });
  assertions++;
}

async function value(sql, params) {
  const { rows } = await db.query(sql, params);
  return Object.values(rows[0])[0];
}

try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, is_sso_user boolean, phone text, phone_confirmed_at timestamptz, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as
      $jwt$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $jwt$;
    grant usage on schema auth to anon, authenticated;
    insert into auth.users values
      ('${admin}', 'admin@example.test', now(), false),
      ('${nonAdmin}', 'user@example.test', now(), false);
  `);

  const phase1to3 = readdirSync(migrationDirectory)
    .filter((file) => file.endsWith(".sql") && file < "20261129000400")
    .sort();
  for (const file of phase1to3) {
    await db.exec(readFileSync(join(migrationDirectory, file), "utf8"));
  }
  await db.exec(readFileSync(join(directory, "seed.sql"), "utf8"));
  await db.exec(`
    insert into admin_private.members values ('${admin}');
    update public.daily_quizzes set published_at = statement_timestamp() where id = '${legacyQuiz}';
  `);
  const phase4to7 = readdirSync(migrationDirectory)
    .filter((file) => file.endsWith(".sql") && file >= "20261129000400")
    .sort();
  for (const file of phase4to7) {
    await db.exec(readFileSync(join(migrationDirectory, file), "utf8"));
  }

  check(await value(`select
    quiz_private.quiz_publication_at('2026-11-29', '00:00', 'Asia/Colombo')
      = '2026-11-28 18:30:00+00'::timestamptz`), true);
  check(await value(`select
    quiz_private.quiz_publication_at('2026-11-29', '18:00', 'UTC')
      = '2026-11-29 18:00:00+00'::timestamptz`), true);
  check(await value(`select has_function_privilege(
    'authenticated', 'quiz_private.run_quiz_automation(integer,text)', 'EXECUTE')`), false);

  // 1. Legacy 20-question compatibility + analytics recording.
  const legacyPayload = await value("select public.get_daily_quiz(4::smallint)");
  check(legacyPayload.questions.length, 20);
  const legacyAnswers = await value(`
    select jsonb_object_agg(s.question_id::text, s.correct_option_id::text)
    from public.question_solutions s join public.daily_quiz_questions l using (question_id)
    where l.quiz_id = $1
  `, [legacyQuiz]);
  const legacyRes = await value("select public.submit_daily_quiz(4::smallint, $1, $2)", [legacyQuiz, legacyAnswers]);
  check(legacyRes.percentage, 100);

  // 2. Role restrictions.
  await db.exec("set role anon");
  await rejects(value("select public.admin_quiz_settings()"), "42501");
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${nonAdmin}', false)`);
  await rejects(value("select public.admin_quiz_analytics()"), "42501");
  await rejects(value("select public.admin_run_quiz_automation()"), "42501");

  // Switch to admin.
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);

  // 3. Settings validation rejects mismatched allocation sum.
  await rejects(
    value(
      "select public.admin_save_quiz_settings(4::smallint, 20, $1::jsonb, $2::jsonb, 4, 3, 7, false, 30, '00:00:00'::time, true, 'strict', 1000, 750, 250)",
      [
        JSON.stringify({ mathematics: 10 }),
        JSON.stringify({ easy: 8, medium: 8, hard: 4 }),
      ],
    ),
    "22023",
  );

  // 4. Insufficient stock returns ok: false with no incomplete active quiz.
  const futureDate = await value("select ((statement_timestamp() at time zone 'Asia/Colombo')::date + 5)::text");
  const insufficient = await value("select public.admin_auto_build_quiz(4::smallint, $1::date, false)", [futureDate]);
  check(insufficient.ok, false);

  // 5. Create and approve 30 Grade 4 questions.
  const taxonomy = await value("select public.admin_bank_taxonomy()");
  const mathCat = taxonomy.categories.find((c) => c.slug === "mathematics");
  const arithTopic = taxonomy.topics.find((t) => t.slug === "arithmetic");
  const approvedIds = [];
  for (let i = 0; i < 30; i++) {
    const bankId = await value(
      "select public.admin_save_bank_question(null,null,null,4::smallint,$1,$2,'medium',$3,$4::text[],1::smallint,$5,null,null,null,null,null)",
      [
        mathCat.id,
        arithTopic.id,
        `தரம் 4 பயிற்சி வினா ${i + 1}: ${i + 10} + 5 = ?`,
        [`${i + 15}`, `${i + 16}`, `${i + 17}`, `${i + 18}`],
        `${i + 10} + 5 = ${i + 15} ஆகும்.`,
      ],
    );
    let det = await value("select public.admin_bank_question($1, 0)", [bankId]);
    await value("select public.admin_transition_bank_question($1,$2,$3,'submit_for_review',null,false)", [
      bankId, det.version_id, det.updated_at,
    ]);
    det = await value("select public.admin_bank_question($1, 0)", [bankId]);
    await value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,true)", [
      bankId, det.version_id, det.updated_at,
    ]);
    approvedIds.push(bankId);
  }

  // 6. Auto-build 20-question quiz for futureDate (with fallback), then cancel to release reservations.
  const difficultyShortage = await value("select public.admin_auto_build_quiz(4::smallint, $1::date, true)", [futureDate]);
  check(difficultyShortage.ok, false);
  ok(difficultyShortage.shortages.some((row) => row.difficulty === "hard"), "Fallback preserves difficulty quotas");
  await value(`select public.admin_save_quiz_settings(4::smallint,20,
    '{"mathematics":6,"logical-reasoning":6,"environment":4,"tamil-language":2,"general-knowledge":2}',
    '{"easy":0,"medium":20,"hard":0}',25,3,7,false,30,'00:00:00',true,'allow_same_grade_approved',1000,750,250)`);
  const built = await value("select public.admin_auto_build_quiz(4::smallint, $1::date, true)", [futureDate]);
  check(built.ok, true);
  check(built.selected_count, 20);
  check(built.used_fallback, true);
  const initialOrder = (await value("select public.admin_managed_quiz($1)", [built.quiz_id])).questions.map((q) => q.id);
  const repeatBuild = await value("select public.admin_auto_build_quiz(4::smallint, $1::date, true)", [futureDate]);
  check(repeatBuild.quiz_id, built.quiz_id);
  check(
    (await value("select public.admin_managed_quiz($1)", [built.quiz_id])).questions.map((q) => q.id),
    initialOrder,
  );

  const calMonth = futureDate.slice(0, 7);
  const calendar = await value("select public.admin_quiz_calendar($1)", [calMonth]);
  ok(calendar.some((d) => d.quiz_date === futureDate && d.grade4?.status === "ready"), "Calendar must show ready quiz");
  const movedDate = await value("select ($1::date + 1)::text", [futureDate]);
  await value("select public.admin_save_managed_quiz($1, 4::smallint, $2::date, $3::uuid[], 'mark_ready')",
    [built.quiz_id, movedDate, initialOrder]);
  check((await value("select public.admin_managed_quiz($1)", [built.quiz_id])).date, movedDate);

  await value("select public.admin_cancel_quiz($1, 'Testing release')", [built.quiz_id]);

  // 7. Keep the legacy Grade 4 quiz and publish the managed Grade 5 quiz for today.
  const g5Ids = [];
  for (let i = 0; i < 26; i++) {
    const bankId = await value(
      "select public.admin_save_bank_question(null,null,null,5::smallint,$1,$2,'medium',$3,$4::text[],2::smallint,$5,null,null,null,null,null)",
      [
        mathCat.id,
        arithTopic.id,
        `தரம் 5 பயிற்சி வினா ${i + 1}: ${i + 20} × 2 = ?`,
        [`${2 * (i + 20) - 2}`, `${2 * (i + 20)}`, `${2 * (i + 20) + 2}`, `${2 * (i + 20) + 4}`],
        `${i + 20} × 2 = ${2 * (i + 20)} ஆகும்.`,
      ],
    );
    let det = await value("select public.admin_bank_question($1, 0)", [bankId]);
    await value("select public.admin_transition_bank_question($1,$2,$3,'submit_for_review',null,false)", [
      bankId, det.version_id, det.updated_at,
    ]);
    det = await value("select public.admin_bank_question($1, 0)", [bankId]);
    await value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,true)", [
      bankId, det.version_id, det.updated_at,
    ]);
    g5Ids.push(bankId);
  }

  const today = await value("select (statement_timestamp() at time zone 'Asia/Colombo')::date::text");
  const g5List = await value("select public.admin_quizzes(5::smallint, 'draft', 0)");
  const existingG5Draft = g5List.find((q) => q.date === today)?.id ?? null;
  const saveG5 = (ids, action) => value(
    "select public.admin_save_managed_quiz($1, 5::smallint, $2::date, $3::uuid[], $4)",
    [existingG5Draft, today, ids, action],
  );
  await rejects(saveG5(g5Ids.slice(0, 20), "publish"), "22023");
  await rejects(saveG5(g5Ids.slice(0, 20), "mark_ready"), "22023");
  await value(`select public.admin_save_quiz_settings(5::smallint,20,'{"mathematics":20}',
    '{"medium":20}',25,3,7,false,30,'00:00:00',true,'strict',1000,750,250,$1::jsonb)`,
    [JSON.stringify({ [arithTopic.id]: 10 })]);
  const pubRes = await saveG5(g5Ids.slice(0, 20), "publish");
  check(pubRes.status, "published");

  // Student RPC serves 20 questions and scores the submission accurately (10/20 = 50%).
  const g5Quiz = await value("select public.get_daily_quiz(5::smallint)");
  check(g5Quiz.questions.length, 20);
  const g5Answers = {};
  for (let i = 0; i < 10; i++) {
    const q = g5Quiz.questions[i];
    g5Answers[q.id] = q.options[1].id; // position 2 is correct
  }
  const attemptKey = "10000000-0000-0000-0000-000000000005";
  const submit = () => value("select public.submit_daily_quiz(5::smallint, $1, $2::jsonb, $3::uuid)", [
    g5Quiz.id,
    JSON.stringify(g5Answers),
    attemptKey,
  ]);
  const g5Result = await submit();
  check(g5Result.correct, 10);
  check(g5Result.unanswered, 10);
  check(g5Result.percentage, 50);
  check(await submit(), g5Result);
  await rejects(value("select public.submit_daily_quiz(5::smallint, $1, '{}'::jsonb, $2::uuid)",
    [g5Quiz.id, attemptKey]), "22023");
  check(await submit(), g5Result);
  check((await value("select public.admin_quiz_analytics(5::smallint, 20)")).submissions.total_attempts, 1);

  await db.exec("reset role");
  const flaggedBank = g5Ids[0];
  await db.query(`insert into quiz_private.quiz_replacement_flags (quiz_id, question_id, bank_id, reason)
    values ($1,$2,$3,'Needs replacement')`, [g5Quiz.id, g5Quiz.questions[0].id, flaggedBank]);
  await db.exec("set role anon");
  check(await value("select public.get_daily_quiz(5::smallint)"), null);
  await rejects(submit(), "P0002");
  await db.exec("set role authenticated");

  // 8. Exceptional audited correction on published quiz using the 26th approved question.
  const corr = await value(
    "select public.admin_correct_published_quiz($1, 1::smallint, $2, 'Fix typo in option')",
    [g5Quiz.id, g5Ids[25]],
  );
  check(corr.position, 1);
  check((await value("select public.get_daily_quiz(5::smallint)")).questions.length, 20);
  check(await submit(), g5Result);
  await rejects(value("select public.submit_daily_quiz(5::smallint, $1, '{}'::jsonb, $2::uuid)",
    [g5Quiz.id, attemptKey]), "22023");
  check(await submit(), g5Result);

  // 9. Availability alerts & automation run.
  const alerts = await value("select public.admin_evaluate_availability_alerts()");
  ok(alerts.length >= 1, "Low stock alerts must be generated when stock < 1000");
  const repeatAlerts = await value("select public.admin_evaluate_availability_alerts()");
  check(repeatAlerts.map((a) => a.id).sort(), alerts.map((a) => a.id).sort());
  await value("select public.admin_resolve_alert($1)", [alerts[0].id]);

  const autoRun = await value("select public.admin_run_quiz_automation(5)");
  ok(autoRun.run_id !== null, "Automation run must be logged");
  const nextDate = await value("select ((statement_timestamp() at time zone 'Asia/Colombo')::date + 1)::text");
  const scheduled = await value("select public.admin_quiz_calendar($1)", [nextDate.slice(0, 7)]);
  const nextGrade4 = scheduled.find((day) => day.quiz_date === nextDate)?.grade4;
  check(nextGrade4?.status, "scheduled");
  await rejects(
    value("select public.submit_daily_quiz(4::smallint, $1, '{}'::jsonb)", [nextGrade4.id]),
    "P0002",
  );
  const rerun = await value("select public.admin_run_quiz_automation(5)");
  check(rerun.prepared_count, 0);
  await value("select public.admin_cancel_quiz($1, 'Cancel future schedule')", [nextGrade4.id]);
  const afterCancel = await value("select public.admin_quiz_calendar($1)", [nextDate.slice(0, 7)]);
  check(afterCancel.find((day) => day.quiz_date === nextDate)?.grade4?.status, "cancelled");
  await value("select public.admin_run_quiz_automation(5)");
  const afterCancelReplay = await value("select public.admin_quiz_calendar($1)", [nextDate.slice(0, 7)]);
  check(afterCancelReplay.find((day) => day.quiz_date === nextDate)?.grade4?.status, "cancelled");

  const overview = await value("select public.admin_availability_overview()");
  ok(overview.grades.length === 2, "Overview must cover Grades 4 and 5");

  // 10. Question report & aggregate analytics.
  const report = (reason) => value("select public.report_quiz_question($1, $2, $3)",
    [g5Quiz.id, g5Quiz.questions[1].id, reason]);
  const reportId = await report("Needs clearer diagram");
  const analytics = await value("select public.admin_quiz_analytics(null, 20)");
  check(analytics.submissions.total_attempts, 2);
  ok(analytics.by_category_topic.some((row) => row.grade_id === 5 && row.category === "mathematics"), "Category and topic analytics must use graded answers");
  ok(analytics.question_stats.some((row) => row.options.length === 4), "Option analytics must include all answer choices");
  ok(analytics.open_reports.length >= 1, "Open question report must appear in analytics");

  await db.exec("reset role");
  await db.query(`insert into quiz_private.quiz_request_buckets (scope, starts_at, accepted)
    select $1, date_bin(interval '10 seconds', clock_timestamp(), '2000-01-01+00'::timestamptz) + i * interval '10 seconds', 600
    from generate_series(-1,1) i
    union all
    select $2, date_bin(interval '1 hour', clock_timestamp(), '2000-01-01+00'::timestamptz) + i * interval '1 hour', 20
    from generate_series(-1,1) i
    on conflict (scope, starts_at) do update set accepted = excluded.accepted`,
    [`submission:${g5Quiz.id}`, `report:${g5Quiz.id}:${g5Quiz.questions[1].id}`]);
  await db.exec("set role anon");
  check(await submit(), g5Result);
  await rejects(value("select public.submit_daily_quiz(5::smallint, $1, '{}'::jsonb, $2::uuid)",
    [g5Quiz.id, attemptKey]), "22023");
  check(await submit(), g5Result);
  check(await report("Needs clearer diagram"), reportId);
  await rejects(value("select public.submit_daily_quiz(5::smallint, $1, '{}'::jsonb)", [g5Quiz.id]), "PT429");
  await rejects(report("A new report exceeds the limit"), "PT429");
  await rejects(value("select public.admin_resolve_question_report($1)", [reportId]), "42501");
  await db.exec("set role authenticated");
  check(await value("select public.admin_resolve_question_report($1)", [reportId]), reportId);
  check((await value("select public.admin_quiz_analytics(5::smallint, 20)")).open_reports.length, 0);
  await db.exec("reset role");
  await db.query("update quiz_private.quiz_submission_events set submitted_at = now() - interval '3 days' where attempt_key = $1", [attemptKey]);
  await db.exec("select quiz_private.prune_quiz_request_data()");
  const retained = await value(`select jsonb_build_object('attempt_key', attempt_key, 'hash', answers_hash, 'receipt', retry_result, 'correct', correct_count)
    from quiz_private.quiz_submission_events where quiz_id = $1`, [g5Quiz.id]);
  check(retained, { attempt_key: null, hash: null, receipt: null, correct: 10 });
  await db.exec("set role authenticated");

  // A shortage can only generate a capped, reviewed batch from an approved category template.
  const replenishmentRow = {
    template_id: "math-add-two-digit", template_version: 1,
    category_id: mathCat.id, topic_id: arithTopic.id,
    text: "25 + 37 இன் பெறுமானம் என்ன?", options: ["52", "62", "64", "72"], correct: 2,
    explanation: "25 + 37 = 62 ஆகும்.", seed: "coverage-test", parameters: { a: 25, b: 37 },
  };
  const replenish = (rows) => value(`select public.admin_save_replenishment(
    4::smallint, 'mathematics', 'medium', 'coverage-test', $1::jsonb)`, [JSON.stringify(rows)]);
  await value("select public.admin_sync_templates($1::jsonb)", [JSON.stringify([{
    id: "math-add-two-digit", version: 1, name: "Addition", categorySlug: "mathematics", topicSlug: "arithmetic",
    subtopicSlug: null, grades: [4, 5], difficulties: ["medium"], defaultConfig: {},
  }])]);
  await rejects(replenish([replenishmentRow]), "22023");
  await value("select public.admin_update_template('math-add-two-digit', 1, 'approve', null, 'Verified example')");
  await value("select public.admin_update_template('math-add-two-digit', 1, 'enable', null, null)");
  await rejects(replenish(Array(21).fill(replenishmentRow)), "22023");
  const replenished = await replenish([replenishmentRow]);
  check(replenished.saved_count, 1);
  check(replenished.auto_approved, false);
  await rejects(replenish([replenishmentRow]), "22023");

  if (process.env.QUIZ_SCALE_TEST === "1") {
    await db.exec("reset role");
    await db.query(`with inserted as (
      insert into public.questions (id, grade_id, body)
      select gen_random_uuid(), (4 + i % 2)::smallint, 'பயிற்சி வினா ' || i || ': ' || i || ' + 5 = ?'
      from generate_series(1, 50000) i returning id, grade_id
    ), registered as (
      insert into quiz_private.question_bank(id, grade_id) select id, grade_id from inserted returning id, grade_id
    )
    insert into quiz_private.question_versions(question_id, bank_id, grade_id, version, source_type, status, category_id, topic_id, difficulty)
    select id, id, grade_id, 1, 'manual', 'approved', $1, $2, 'medium' from registered`, [mathCat.id, arithTopic.id]);
    await db.query(`insert into quiz_private.quiz_submission_events (quiz_id, grade_id, correct_count, total_count, percentage)
      select $1, 5, i % 26, 25, (i % 26) * 4 from generate_series(1, 50000) i`, [g5Quiz.id]);
    await db.exec("analyze; set role authenticated");
    const benchmarkDate = await value("select ((statement_timestamp() at time zone 'Asia/Colombo')::date + 90)::text");
    for (const [name, query, args] of [
      ["25-question selection and reservations", "select public.admin_auto_build_quiz(4::smallint, $1::date, true)", [benchmarkDate]],
      ["aggregate analytics across 50,000 submissions", "select public.admin_quiz_analytics(null, 20)", []],
      ["bounded bank search", "select public.admin_bank_questions(4::smallint,'10000',null,null,null,'approved',null,null,'newest',0,false)", []],
    ]) {
      const started = performance.now();
      const result = await value(query, args);
      ok(result !== null, `${name} returned no result`);
      if (name.startsWith("25-question")) check(result.selected_count, 25);
      console.log(`${name}: ${Math.round(performance.now() - started)} ms`);
    }
    await db.exec("reset role");
    const plan = await db.query(`explain (analyze, buffers, costs off)
      select bank_id from quiz_private.current_bank_questions
      where grade_id = 4 and status = 'approved' and category_id = $1 order by revision_at desc limit 26`, [mathCat.id]);
    console.log(plan.rows.map((row) => row["QUERY PLAN"]).join("\n"));
  }

  console.log(`Phases 7-10 database tests passed: ${assertions} assertions.`);
} finally {
  await db.close();
}
