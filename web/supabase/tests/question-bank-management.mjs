import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const directory = process.argv[2];
if (!directory) throw new Error("Pass the absolute path to web/supabase.");
const finalMigration = "20261129000200_question_bank_management.sql";
const migrationDirectory = join(directory, "migrations");
const admin = "10000000-0000-0000-0000-000000000001";
const quiz = "6784c48f-7167-8ff1-8ce4-24feb2babc17";
const db = new PGlite();
let assertions = 0;

function check(actual, expected) {
  assert.deepEqual(actual, expected);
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

function list({
  grade = null, search = null, category = null, topic = null, difficulty = null,
  status = null, source = null, usage = null, sort = "newest", offset = 0, download = false,
} = {}) {
  return value("select public.admin_bank_questions($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
    [grade, search, category, topic, difficulty, status, source, usage, sort, offset, download]);
}

function save({
  id = null, version = null, revision = null, grade = 4, category, topic, difficulty = "medium",
  text = "சிறப்பு பயிற்சி வினா", choices = ["1", "2", "3", "4"], correct = 2, explanation = "சரியான விடை இரண்டு.",
  image = null, alt = null,
}) {
  return value("select public.admin_save_bank_question($1,$2,$3,$4,$5,$6,$7,$8,$9::text[],$10,$11,$12,$13,null,$14,$15)",
    [id, version, revision, grade, category, topic, difficulty, text, choices, correct,
      explanation, image, alt, "Original exercise", "Teacher permission"]);
}

function detail(id, offset = 0) {
  return value("select public.admin_bank_question($1,$2)", [id, offset]);
}

function setCategory({ id = null, slug = null, name, active = true, revision = null }) {
  return value("select public.admin_save_bank_category($1,$2,$3,$4,$5)", [id, slug, name, active, revision]);
}

function setTopic({ id = null, category, parent = null, slug = null, name, grades = [4, 5], active = true, revision = null }) {
  return value("select public.admin_save_bank_topic($1,$2,$3,$4,$5,$6::smallint[],$7,$8)", [
    id, category, parent, slug, name, grades, active, revision,
  ]);
}

async function setArchive(question, archive) {
  return value("select public.admin_archive_bank_question($1,$2,$3,$4)", [
    question.id, question.version_id, question.updated_at, archive,
  ]);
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
    insert into auth.users values ('${admin}', 'admin@example.test', now(), false);
  `);
  const migrations = readdirSync(migrationDirectory)
    .filter((file) => file.endsWith(".sql") && file < finalMigration)
    .sort();
  for (const file of migrations) await db.exec(readFileSync(join(migrationDirectory, file), "utf8"));
  await db.exec(readFileSync(join(directory, "seed.sql"), "utf8"));
  await db.exec(`
    insert into admin_private.members values ('${admin}');
    update public.daily_quizzes set published_at = statement_timestamp() where id = '${quiz}';
  `);
  const publishedQuiz = await value("select public.get_daily_quiz(4::smallint)");
  check(publishedQuiz.questions.length, 20);
  const legacyId = publishedQuiz.questions[0].id;
  const legacyAnswers = await value(`
    select jsonb_object_agg(s.question_id::text, s.correct_option_id::text)
    from public.question_solutions s join public.daily_quiz_questions l using (question_id)
    where l.quiz_id = $1
  `, [quiz]);
  const publishedResult = await value("select public.submit_daily_quiz(4::smallint,$1,$2)", [quiz, legacyAnswers]);
  await db.exec(readFileSync(join(migrationDirectory, finalMigration), "utf8"));

  await db.exec("set role anon");
  await rejects(() => list(), "42501");
  await db.exec("set role authenticated");
  await rejects(() => list(), "42501");
  await rejects(() => value("select public.admin_bank_taxonomy()"), "42501");
  await rejects(() => save({}), "42501");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [admin]);
  await rejects(() => value("select count(*) from quiz_private.question_categories"), "42501");

  const seeded = await value("select public.admin_bank_taxonomy()");
  check(seeded.categories.length, 5);
  check(seeded.topics.length, 12);
  const math = seeded.categories.find((entry) => entry.slug === "mathematics");
  const other = seeded.categories.find((entry) => entry.slug === "environment");
  const parent = seeded.topics.find((entry) => entry.slug === "measurement");
  const subtopic = seeded.topics.find((entry) => entry.slug === "length");
  const category = await setCategory({ slug: "teacher-practice", name: "ஆசிரியர் பயிற்சி" });
  const topic = await setTopic({ category, slug: "exercise", name: "பயிற்சி", grades: [4] });
  const child = await setTopic({ category, parent: topic, slug: "practice-one", name: "முதல் பயிற்சி", grades: [4] });
  await rejects(() => setCategory({ slug: "teacher-practice", name: "மற்றொரு வகை" }), "23505");
  await rejects(() => setTopic({ category, parent: child, slug: "nested", name: "ஆழமான தலைப்பு" }), "22023");
  await rejects(() => setTopic({ category, parent: topic, slug: "wrong-grade", name: "புதிய தலைப்பு", grades: [5] }), "22023");
  await rejects(() => setTopic({ category, parent: subtopic.id, slug: "wrong-category", name: "புதிய தலைப்பு" }), "22023");
  await rejects(() => save({ category, topic, grade: 5 }), "22023");
  await rejects(() => save({ category: other.id, topic: subtopic.id }), "22023");
  await rejects(() => save({ category, topic, choices: ["1", "2", "2 ", "4"] }), "22023");
  await rejects(() => save({ category, topic, choices: ["1", "2", "3", "\t"] }), "22023");
  await rejects(() => save({ category, topic, choices: ["1", "2", "3"] }), "22023");
  await rejects(() => save({ category, topic, correct: 5 }), "22023");
  await rejects(() => save({ category, topic, text: "English question" }), "22023");
  await rejects(() => save({ category, topic, explanation: "" }), "22023");
  await rejects(() => save({ category, topic, image: "http://example.test/diagram", alt: "வரைபடம்" }), "22023");
  await rejects(() => save({ category, topic, image: "https://example.test/diagram" }), "22023");

  const legacy = await detail(legacyId);
  check(legacy.source, "legacy");
  check(legacy.topic, null);
  check(legacy.published_count, 1);
  check(legacy.usage[0].state, "published");
  const legacyMeta = { id: legacy.id, version: legacy.version_id, revision: legacy.updated_at, category: math.id, topic: subtopic.id };
  await save({ ...legacyMeta, text: "நீளத்தை அளவிடும் வினா" });
  const edited = await detail(legacyId);
  check(edited.version, 2);
  check(edited.source, "manual");
  check(edited.status, "draft");
  check(edited.topic, "measurement");
  check(edited.subtopic, "length");
  check(edited.published_count, 1);
  check((await list({ topic: parent.id, usage: "published" })).map(({ id }) => id), [legacyId]);
  check(await value("select public.get_daily_quiz(4::smallint)"), publishedQuiz);
  check(await value("select public.submit_daily_quiz(4::smallint,$1,$2)", [quiz, legacyAnswers]), publishedResult);
  await rejects(() => save(legacyMeta), "40001");

  const id = await save({ category, topic: child, image: "https://example.test/diagram", alt: "வரைபடம்" });
  const question = await detail(id);
  check(question.options, ["1", "2", "3", "4"]);
  check(question.correct, 2);
  check(question.creator_id, admin);
  check(question.source_reference, "Original exercise");
  check(question.source_permission, "Teacher permission");
  check(question.published_count, 0);
  check(question.last_published_date, null);
  check(question.image_alt, "வரைபடம்");
  check((await list({ search: "சிறப்பு", grade: 4, category, topic, difficulty: "medium", status: "draft", source: "manual", usage: "unused" }))
    .map((row) => row.id), [id]);
  await setArchive(question, true);
  const archived = await detail(id);
  check(archived.status, "archived");
  await rejects(() => setArchive(question, false), "40001");
  await rejects(() => save({ id, version: archived.version_id, revision: archived.updated_at, category, topic: child }), "22023");
  await setArchive(archived, false);
  check((await detail(id)).status, "draft");

  const filter = { sort: "question", search: "வரிசை", category };
  for (let position = 1; position <= 30; position++) {
    await save({ category, topic, text: `வரிசை ${String(position).padStart(2, "0")}` });
  }
  const firstPage = await list(filter);
  const nextPage = await list({ ...filter, offset: 25 });
  const exportPage = await list({ ...filter, download: true });
  check(firstPage.length, 26);
  check(nextPage.length, 5);
  check(firstPage[25].id, nextPage[0].id);
  check(firstPage[0].text, "வரிசை 01");
  check(nextPage.at(-1).text, "வரிசை 30");
  check(exportPage.map((row) => row.id), firstPage.slice(0, 25).map((row) => row.id));
  check(exportPage[0].options, ["1", "2", "3", "4"]);
  check(exportPage[0].topic, "exercise");
  await rejects(() => list({ search: "x".repeat(161) }), "22023");

  const all = await value("select public.admin_bank_taxonomy()");
  const categoryRecord = all.categories.find((entry) => entry.id === category);
  const topicRecord = all.topics.find((entry) => entry.id === topic);
  await rejects(() => setTopic({ id: topic, category, name: "பயிற்சி", grades: [5], revision: topicRecord.updated_at }), "22023");
  await setTopic({ id: topic, category, name: "புதிய பயிற்சி", grades: [4], active: false, revision: topicRecord.updated_at });
  await rejects(() => save({ category, topic: child }), "22023");
  check((await detail(id)).topic_name, "புதிய பயிற்சி");
  await setCategory({ id: category, name: "புதிய வகை", active: false, revision: categoryRecord.updated_at });
  await rejects(() => setCategory({ id: category, name: "பழைய தகவல்", active: true, revision: categoryRecord.updated_at }), "40001");
  await rejects(() => save({ category, topic: child }), "22023");
  check((await detail(id)).category_name, "புதிய வகை");
  check((await list({ category })).length, 26);
  await db.exec("reset role");
  check(await value("select count(*)::int from public.daily_quiz_questions where quiz_id = $1", [quiz]), 20);
  await rejects(() => db.query("delete from public.questions where id = $1", [legacyId]), "P0001");
  check(await value("select count(*)::int from quiz_private.question_versions where bank_id = $1", [legacyId]), 2);
  console.log(`${assertions} question bank and taxonomy assertions passed`);
} catch (error) {
  console.error(error.message, error.code ?? "", error.where ?? "");
  process.exitCode = 1;
} finally {
  await db.close();
}
