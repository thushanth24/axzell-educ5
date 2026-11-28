import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const directory = process.argv[2];
if (!directory) throw new Error("Pass the absolute path to web/supabase.");
const finalMigration = "20261129000400_question_review_and_versioning.sql";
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
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, is_sso_user boolean);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    insert into auth.users values
      ('${admin}', 'admin@example.test', now(), false),
      ('${nonAdmin}', 'user@example.test', now(), false);
  `);

  const migrations = readdirSync(migrationDirectory)
    .filter((file) => file.endsWith(".sql") && file < finalMigration)
    .sort();
  for (const file of migrations) {
    await db.exec(readFileSync(join(migrationDirectory, file), "utf8"));
  }
  await db.exec(readFileSync(join(directory, "seed.sql"), "utf8"));
  await db.exec(`
    insert into admin_private.members values ('${admin}');
    update public.daily_quizzes set published_at = statement_timestamp() where id = '${legacyQuiz}';
  `);
  const legacyBefore = await value("select public.get_daily_quiz(4::smallint)");
  const legacyScore = await value("select public.submit_daily_quiz(4::smallint,$1,'{}'::jsonb)", [legacyQuiz]);
  await db.exec(readFileSync(join(migrationDirectory, finalMigration), "utf8"));

  // 1. Role restrictions.
  await db.exec("set role anon");
  await rejects(value("select public.admin_review_queue()"), "42501");
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${nonAdmin}', false)`);
  await rejects(value("select public.admin_review_queue()"), "42501");

  // Switch to admin.
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const taxonomy = await value("select public.admin_bank_taxonomy()");
  const mathCat = taxonomy.categories.find((c) => c.slug === "mathematics");
  const arithTopic = taxonomy.topics.find((t) => t.slug === "arithmetic");

  // 2. Create draft question -> logs 'created' in review_history.
  const bankId = await value(
    "select public.admin_save_bank_question(null,null,null,4::smallint,$1,$2,'easy',$3,$4::text[],2::smallint,$5,null,null,null,'Src','Perm')",
    [mathCat.id, arithTopic.id, "கூட்டல் வினா: 12 + 15 = ?", ["25", "27", "28", "29"], "12 + 15 = 27 ஆகும்."],
  );
  let detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  check(detail.status, "draft");
  check(detail.review_history.length, 1);
  check(detail.review_history[0].action, "created");

  // 3. Cannot approve directly from draft or without factual verification.
  await rejects(
    value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,true)", [
      bankId, detail.version_id, detail.updated_at,
    ]),
    "22023",
  );

  // Submit for review -> pending_review.
  await value("select public.admin_transition_bank_question($1,$2,$3,'submit_for_review',null,false)", [
    bankId, detail.version_id, detail.updated_at,
  ]);
  detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  check(detail.status, "pending_review");

  // Approve requires factual_verified = true.
  await rejects(
    value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,false)", [
      bankId, detail.version_id, detail.updated_at,
    ]),
    "22023",
  );

  // Reject requires reason.
  await rejects(
    value("select public.admin_transition_bank_question($1,$2,$3,'reject','',false)", [
      bankId, detail.version_id, detail.updated_at,
    ]),
    "22023",
  );

  // Approve with factual_verified = true.
  await value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,true)", [
    bankId, detail.version_id, detail.updated_at,
  ]);
  detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  check(detail.status, "approved");
  const v1Id = detail.version_id;

  // 4. Editing approved content creates v2 in draft and leaves v1 intact.
  await value(
    "select public.admin_save_bank_question($1,$2,$3,4::smallint,$4,$5,'medium',$6,$7::text[],2::smallint,$8,null,null,null,'Src','Perm')",
    [bankId, detail.version_id, detail.updated_at, mathCat.id, arithTopic.id, "கூட்டல் வினா: 12 + 16 = ?", ["26", "28", "29", "30"], "12 + 16 = 28 ஆகும்."],
  );
  detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  check(detail.version, 2);
  check(detail.status, "draft");
  const v2Id = detail.version_id;

  // A new release requires the latest approved version. Existing historical quizzes keep their pinned versions.
  await db.exec("reset role");
  await rejects(value("select quiz_private.assert_version_schedulable($1)", [v2Id]), "22023");
  await rejects(value("select quiz_private.assert_version_schedulable($1)", [v1Id]), "22023");
  await rejects(value("update public.questions set body='திருத்தம்' where id=$1 returning id", [v1Id]), "P0001");

  // Switch back to admin, submit v2 -> approve v2 -> revoke v2 -> verify audit history.
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  await value("select public.admin_transition_bank_question($1,$2,$3,'submit_for_review',null,false)", [
    bankId, detail.version_id, detail.updated_at,
  ]);
  detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  await value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,true)", [
    bankId, detail.version_id, detail.updated_at,
  ]);
  detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  await value("select public.admin_transition_bank_question($1,$2,$3,'revoke','Needs clearer wording',false)", [
    bankId, detail.version_id, detail.updated_at,
  ]);
  detail = await value("select public.admin_bank_question($1, 0)", [bankId]);
  check(detail.status, "rejected");
  check(detail.rejection_reason, "Needs clearer wording");
  ok(detail.review_history.length >= 6, "Audit history must record all transitions");

  // 6. Bulk review with one valid item and one stale-version conflict item.
  const bankId2 = await value(
    "select public.admin_save_bank_question(null,null,null,4::smallint,$1,$2,'easy',$3,$4::text[],1::smallint,$5,null,null,null,null,null)",
    [mathCat.id, arithTopic.id, "பெருக்கல் வினா: 4 × 5 = ?", ["20", "25", "30", "35"], "4 × 5 = 20 ஆகும்."],
  );
  let detail2 = await value("select public.admin_bank_question($1, 0)", [bankId2]);
  await value("select public.admin_transition_bank_question($1,$2,$3,'submit_for_review',null,false)", [
    bankId2, detail2.version_id, detail2.updated_at,
  ]);
  detail2 = await value("select public.admin_bank_question($1, 0)", [bankId2]);

  // Verify review queue returns pending_review item.
  const queue = await value("select public.admin_review_queue('pending_review', 4::smallint, $1, null, null, 0)", [mathCat.id]);
  ok(queue.some((q) => q.id === bankId2), "Pending review item must appear in review queue");

  const bulkRes = await value(
    "select public.admin_bulk_review_questions($1::jsonb, 'approve', null, true)",
    [
      JSON.stringify([
        { id: bankId2, version_id: detail2.version_id, updated_at: detail2.updated_at },
        { id: bankId, version_id: v1Id, updated_at: detail.updated_at }, // stale version_id -> conflict
      ]),
    ],
  );
  check(bulkRes.updated_count, 1);
  check(bulkRes.conflict_count, 1);

  await db.exec("reset role");
  const olderDraft = await value("select id from public.daily_quizzes where grade_id=5 and published_at is null limit 1");
  await rejects(value("update public.daily_quizzes set published_at=statement_timestamp() where id=$1 returning id", [olderDraft]), "22023");

  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const imported = await value(
    "select public.admin_start_import_batch('review-test','review.json',1,1,1,0.45,$1)", ["a".repeat(64)],
  );
  const importedChunk = await value("select public.admin_import_batch_chunk($1,0,$2::jsonb)", [
    imported.batch_id, JSON.stringify([{
      row_index: 0, grade: 4, category_id: mathCat.id, topic_id: arithTopic.id, difficulty: "easy",
      text: "அறுபதுடன் நான்கைக் கூட்டுக.", options: ["63", "64", "65", "66"], correct: 2, explanation: "விடை அறுபத்து நான்கு.",
    }]),
  ]);
  await value("select public.admin_finish_import_batch($1)", [imported.batch_id]);
  const importedId = importedChunk.outcomes[0].bank_id;
  const initialImport = await value("select public.admin_bank_question($1)", [importedId]);
  check(initialImport.review_history[0].action, "submitted_for_review");
  const generationId = "20000000-0000-0000-0000-000000000001";
  await db.exec("reset role");
  await db.query("update quiz_private.question_versions set generation_batch_id=$1 where question_id=$2", [generationId, initialImport.version_id]);
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  await value(
    "select public.admin_save_bank_question($1,$2,$3,4::smallint,$4,$5,'easy',$6,$7::text[],2::smallint,$8,null,null,null,null,null)",
    [importedId, initialImport.version_id, initialImport.updated_at, mathCat.id, arithTopic.id,
      "அறுபதுடன் ஐந்தைக் கூட்டுக.", ["64", "65", "66", "67"], "விடை அறுபத்தைந்து."],
  );
  const lineage = await value("select public.admin_review_queue('draft',4::smallint,$1,$2,null,0,$3)", [mathCat.id, imported.batch_id, generationId]);
  check(lineage.map((row) => row.id), [importedId]);
  check(lineage[0].import_batch_id, imported.batch_id);
  check(lineage[0].generation_batch_id, generationId);

  // Exercise the same RPC used by the admin editor to create, schedule, reopen and republish.
  const versions = [];
  for (let n = 1; n <= 21; n++) {
    const answer = n + 40;
    const id = await value(
      "select public.admin_save_bank_question(null,null,null,4::smallint,$1,$2,'easy',$3,$4::text[],1::smallint,$5,null,null,null,null,null)",
      [mathCat.id, arithTopic.id, `கூட்டல் சோதனை ${n}: நாற்பதுடன் ${n} ஐக் கூட்டுக.`,
        [answer, answer + 1, answer + 2, answer + 3].map(String), `விடை ${answer} ஆகும்.`],
    );
    let item = await value("select public.admin_bank_question($1)", [id]);
    await value("select public.admin_transition_bank_question($1,$2,$3,'submit_for_review')", [id, item.version_id, item.updated_at]);
    item = await value("select public.admin_bank_question($1)", [id]);
    await value("select public.admin_transition_bank_question($1,$2,$3,'approve',null,true)", [id, item.version_id, item.updated_at]);
    const approved = await value("select public.admin_bank_question($1)", [id]);
    versions.push({ id, version: approved.version_id, updated: approved.updated_at });
  }
  const originalIds = versions.slice(0, 20).map((item) => item.version);
  const nextDate = await value("select (current_date + 12)::text");
  const saveApproved = (ids, id = null, version = null) => value(
    "select public.admin_save_reviewed_quiz($1,4::smallint,$2,$3::uuid[],$4,true)", [id, nextDate, ids, version],
  );
  await rejects(saveApproved([...originalIds.slice(0, 19), v2Id]), "22023");
  await db.exec("reset role");
  const directDraft = await value("insert into public.daily_quizzes(grade_id,quiz_date) values (4,quiz_private.colombo_date()+11) returning id");
  await db.query(`
    insert into public.daily_quiz_questions(quiz_id,grade_id,question_id,position)
    select $1,4,id,position from unnest($2::uuid[]) with ordinality as item(id,position)
  `, [directDraft, [...originalIds.slice(0, 19), v2Id]]);
  await rejects(value("update public.daily_quizzes set published_at=statement_timestamp() where id=$1 returning id", [directDraft]), "22023");
  check(await value("select count(*)::int from quiz_private.quiz_question_snapshots where quiz_id=$1", [directDraft]), 0);
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const scheduledId = await saveApproved(originalIds);
  await db.exec("reset role");
  const snapshotsSql = "select coalesce(jsonb_agg(to_jsonb(s) order by s.position),'[]'::jsonb) from quiz_private.quiz_question_snapshots s where quiz_id=$1";
  const scheduledSnapshots = await value(snapshotsSql, [scheduledId]);
  check(scheduledSnapshots.map((item) => item.question_id), originalIds);
  check(scheduledSnapshots[0].correct_option_id, scheduledSnapshots[0].options[0].id);
  check(await value("select public.get_daily_quiz(4::smallint)"), legacyBefore);
  check(await value("select public.submit_daily_quiz(4::smallint,$1,'{}'::jsonb)", [legacyQuiz]), legacyScore);

  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const first = versions[0];
  const revoke = await value("select public.admin_transition_bank_question($1,$2,$3,'revoke','Check answer again')", [first.id, first.version, first.updated]);
  check(new Set(revoke.affected_future_quizzes.map((item) => item.quiz_id)), new Set([scheduledId, directDraft]));
  check((await value("select public.admin_quiz_editor($1)", [scheduledId])).needsReplacement, true);

  // Simulate the student-visible date while retaining the held quiz record.
  await db.exec(`reset role; create or replace function quiz_private.colombo_date()
    returns date language sql stable set search_path='' as $$ select '${nextDate}'::date $$; set role anon`);
  check(await value("select public.get_daily_quiz(4::smallint)"), null);
  await rejects(value("select public.submit_daily_quiz(4::smallint,$1,'{}'::jsonb)", [scheduledId]), "P0002");
  await db.exec("reset role");
  check(await value(snapshotsSql, [scheduledId]), scheduledSnapshots);

  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  await value("select public.admin_reopen_scheduled_quiz($1)", [scheduledId]);
  const reopened = await value("select public.admin_quiz_editor($1)", [scheduledId]);
  check(reopened.publishedAt, null);
  const replacementIds = [...originalIds.slice(1), versions[20].version];
  check(await saveApproved(replacementIds, scheduledId, reopened.version), scheduledId);
  check((await value("select public.admin_quiz_editor($1)", [scheduledId])).needsReplacement, false);
  await db.exec("set role anon");
  const released = await value("select public.get_daily_quiz(4::smallint)");
  check(released.questions.map((item) => item.id), replacementIds);
  check((await value("select public.submit_daily_quiz(4::smallint,$1,'{}'::jsonb)", [scheduledId])).unanswered, 20);

  console.log(`Phase 4 database tests passed: ${assertions} assertions.`);
} catch (error) {
  console.error(error.message, error.code ?? "", error.where ?? "");
  process.exitCode = 1;
} finally {
  await db.close();
}
