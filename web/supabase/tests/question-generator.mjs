import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const directory = process.argv[2];
if (!directory) throw new Error("Pass the absolute path to web/supabase.");
const finalMigration = "20261129000500_question_generator_and_templates.sql";
const migrationDirectory = join(directory, "migrations");
const admin = "10000000-0000-0000-0000-000000000001";
const nonAdmin = "10000000-0000-0000-0000-000000000002";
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
  await db.exec(readFileSync(join(migrationDirectory, finalMigration), "utf8"));
  await db.exec(`insert into admin_private.members values ('${admin}');`);

  // 1. Role restrictions.
  await db.exec("set role anon");
  await rejects(value("select public.admin_list_templates()"), "42501");
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${nonAdmin}', false)`);
  await rejects(value("select public.admin_list_templates()"), "42501");

  // Switch to admin.
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const taxonomy = await value("select public.admin_bank_taxonomy()");
  const mathCat = taxonomy.categories.find((c) => c.slug === "mathematics");
  const arithTopic = taxonomy.topics.find((t) => t.slug === "arithmetic");

  // 2. Sync template v1, approve v1, then sync v2 -> v2 must remain 'draft' (approval does not carry over).
  await value("select public.admin_sync_templates($1::jsonb)", [
    JSON.stringify([
      {
        id: "math-add-two-digit",
        version: 1,
        name: "Addition v1",
        categorySlug: "mathematics",
        topicSlug: "arithmetic",
        subtopicSlug: null,
        grades: [4, 5],
        difficulties: ["easy", "medium", "hard"],
        defaultConfig: {},
      },
    ]),
  ]);
  await rejects(value("select public.admin_update_template('math-add-two-digit', 1, 'approve', null, null)"), "22023");
  await value("select public.admin_update_template('math-add-two-digit', 1, 'approve', null, 'Teacher review fixture')");
  await value("select public.admin_sync_templates($1::jsonb)", [
    JSON.stringify([
      {
        id: "math-add-two-digit",
        version: 2,
        name: "Addition v2",
        categorySlug: "mathematics",
        topicSlug: "arithmetic",
        subtopicSlug: null,
        grades: [4, 5],
        difficulties: ["easy", "medium", "hard"],
        defaultConfig: {},
      },
    ]),
  ]);
  const list = await value("select public.admin_list_templates()");
  const v1 = list.templates.find((t) => t.template_id === "math-add-two-digit" && t.version === 1);
  const v2 = list.templates.find((t) => t.template_id === "math-add-two-digit" && t.version === 2);
  check(v1.approval_status, "approved");
  check(v2.approval_status, "draft");
  check(list.settings.auto_approve_generated, false);

  const sampleRow = {
    category_id: mathCat.id,
    topic_id: arithTopic.id,
    text: "25 + 37 இன் பெறுமானம் என்ன?",
    options: ["52", "62", "64", "72"],
    correct: 2,
    explanation: "25 + 37 = 62 ஆகும்.",
    seed: "s1",
    parameters: { a: 25, b: 37 },
    template_fingerprint: "a".repeat(64),
  };

  // 3. Auto-approve is rejected when setting is off.
  await rejects(
    value("select public.admin_save_generated_batch($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)", [
      "gen-auto-off", "math-add-two-digit", 1, 4, "easy", "s1", 1, true, JSON.stringify([sampleRow]),
    ]),
    "22023",
  );

  // 4. Disabled template cannot save generated questions.
  await value("select public.admin_update_template('math-add-two-digit', 1, 'disable', null, 'Maintenance')");
  await rejects(
    value("select public.admin_save_generated_batch($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)", [
      "gen-disabled", "math-add-two-digit", 1, 4, "easy", "s1", 1, false, JSON.stringify([sampleRow]),
    ]),
    "22023",
  );

  // Re-enable and save as pending_review.
  await value("select public.admin_update_template('math-add-two-digit', 1, 'enable', null, null)");
  const saved = await value("select public.admin_save_generated_batch($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)", [
    "gen-ok-1", "math-add-two-digit", 1, 4, "easy", "s1", 1, false, JSON.stringify([sampleRow]),
  ]);
  check(saved.status, "completed");
  check(saved.saved_count, 1);
  check(saved.auto_approved, false);

  // 5. Idempotency: repeating same key returns same batch without inserting duplicates.
  const retry = await value("select public.admin_save_generated_batch($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)", [
    "gen-ok-1", "math-add-two-digit", 1, 4, "easy", "s1", 1, false, JSON.stringify([sampleRow]),
  ]);
  check(retry.id, saved.id);

  // 6. Existing fingerprints & generation batches RPCs.
  const fps = await value("select public.admin_existing_template_fingerprints('math-add-two-digit', 1)");
  check(fps.length, 1);
  ok(!fps.includes("a".repeat(64)), "Database must compute its own template fingerprint");
  const batches = await value("select public.admin_generation_batches(0)");
  check(batches.length, 1);

  const repeat = { ...sampleRow, text: "இரண்டு எண்களின் கூட்டுத்தொகை எவ்வளவு? 25 + 37", template_fingerprint: "b".repeat(64) };
  const duplicate = await value("select public.admin_save_generated_batch($1,null,null,4::smallint,'easy','s2',1,false,$2::jsonb)", [
    "generated-group", JSON.stringify([{ ...repeat, template_id: "math-add-two-digit", template_version: 1 }]),
  ]);
  check(duplicate.saved_count, 0);
  check(duplicate.duplicate_count, 1);
  check(duplicate.template_id, null);
  await rejects(value("select public.admin_save_generated_batch($1,$2,1,4::smallint,'easy','s1',1,false,$3::jsonb)", [
    "gen-ok-1", "math-add-two-digit", JSON.stringify([repeat]),
  ]), "22023");
  await rejects(value("select public.admin_update_template('math-add-two-digit',1,'save_config','{\"minScale\":11}'::jsonb,null)"), "22023");
  const changed = await value("select public.admin_update_template('math-add-two-digit',1,'save_config','{\"minScale\":2,\"maxScale\":4}'::jsonb,null)");
  check(changed.approval_status, "draft");
  check(changed.config, { minScale: 2, maxScale: 4 });

  console.log(`Phase 5-6 database tests passed: ${assertions} assertions.`);
} finally {
  await db.close();
}
