import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const directory = process.argv[2];
if (!directory) throw new Error("Pass the absolute path to web/supabase.");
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

function jsHash(grade, text, options, correctZeroBased) {
  const norm = (s) => s.replace(/[\uFEFF\u200B]/g, "").normalize("NFC").replace(/[\s\u00A0]+/g, " ").trim();
  const nOpts = options.map(norm);
  const nCorrect = nOpts[correctZeroBased];
  const sorted = [...nOpts].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return createHash("sha256").update(JSON.stringify([grade, norm(text), sorted, nCorrect]), "utf8").digest("hex");
}

function startBatch(key, filename, total, valid, selected, digest = "a".repeat(64)) {
  return value("select public.admin_start_import_batch($1, $2, $3, $4, $5, $6, $7)",
    [key, filename, total, valid, selected, 0.45, digest]);
}

function saveChunk(batch, index, rows) {
  return value("select public.admin_import_batch_chunk($1, $2, $3::jsonb)", [batch, index, JSON.stringify(rows)]);
}

function finishBatch(batch) {
  return value("select public.admin_finish_import_batch($1)", [batch]);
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

  const finalMigration = "20261129000300_question_import_and_duplicates.sql";
  const migrations = readdirSync(migrationDirectory)
    .filter((file) => file.endsWith(".sql") && file < finalMigration)
    .sort();
  for (const file of migrations) {
    await db.exec(readFileSync(join(migrationDirectory, file), "utf8"));
  }
  await db.exec(readFileSync(join(directory, "seed.sql"), "utf8"));
  await db.exec(readFileSync(join(migrationDirectory, finalMigration), "utf8"));
  await db.exec(`insert into admin_private.members values ('${admin}');`);

  // 1. Verify backfill of normalized_hash on existing 40 seeded questions.
  const backfilled = await value("select count(*)::int from quiz_private.question_bank where normalized_hash is not null");
  check(backfilled, 40);

  // 2. Verify JS hash === PostgreSQL hash for Tamil + math symbols + units.
  const sampleText = "ஒரு சதுரத்தின் பக்கம் 6 cm எனில் சுற்றளவு (4 × 6 cm) என்ன?";
  const sampleOpts = ["12 cm", "24 cm", "36 cm", "48 cm"];
  const pgHash = await value(
    "select quiz_private.compute_question_hash(4::smallint, $1, $2::text[], 2::smallint)",
    [sampleText, sampleOpts],
  );
  check(pgHash, jsHash(4, sampleText, sampleOpts, 1));

  // 3. Role restrictions: anon & non-admin denied.
  await db.exec("set role anon");
  await rejects(value("select public.admin_import_batches(0)"), "42501");
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${nonAdmin}', false)`);
  await rejects(value("select public.admin_import_batches(0)"), "42501");

  // Switch to admin.
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const taxonomy = await value("select public.admin_bank_taxonomy()");
  const mathCat = taxonomy.categories.find((c) => c.slug === "mathematics");
  const arithTopic = taxonomy.topics.find((t) => t.slug === "arithmetic");
  ok(mathCat && arithTopic, "Seeded mathematics/arithmetic taxonomy must exist");

  // 4. Start batch, import 2 valid rows (with 1 invalid row skipped) -> pending_review.
  const start1 = await startBatch("batch-key-1", "test-batch.json", 3, 2, 2);
  check(start1.already_completed, false);

  const chunk1 = await value(
    "select public.admin_import_batch_chunk($1, $2, $3::jsonb)",
    [
      start1.batch_id,
      0,
      JSON.stringify([
        {
          row_index: 0,
          grade: 4,
          category_id: mathCat.id,
          topic_id: arithTopic.id,
          difficulty: "easy",
          text: sampleText,
          options: sampleOpts,
          correct: 2,
          explanation: "4 × 6 cm = 24 cm ஆகும்.",
          source_reference: "Unit Test",
          source_permission: "Internal",
          template_id: "test-template",
          template_version: 1,
          parameters: { sides: 4, dimensions: { side: 6 } },
        },
        {
          row_index: 1,
          grade: 4,
          category_id: mathCat.id,
          topic_id: arithTopic.id,
          difficulty: "medium",
          text: "ஒரு கூடையில் 25 மாம்பழங்கள் உள்ளன. அதில் 9 பழங்கள் கொடுக்கப்பட்டால் மீதி எத்தனை?",
          options: ["14", "15", "16", "17"],
          correct: 3,
          explanation: "25 - 9 = 16 மாம்பழங்கள் மீதி.",
        },
      ]),
    ],
  );
  check(chunk1.skipped_chunk, false);
  check(chunk1.outcomes.length, 2);
  check(chunk1.outcomes[0].outcome, "imported");
  check(chunk1.outcomes[1].outcome, "imported");

  const finished1 = await finishBatch(start1.batch_id);
  check(finished1.status, "partial");
  check(finished1.imported_count, 2);
  check(finished1.error_count, 1);

  const importedBankId = chunk1.outcomes[0].bank_id;
  const importedDetail = await value("select public.admin_bank_question($1, 0)", [importedBankId]);
  check(importedDetail.status, "pending_review");
  check(importedDetail.source, "imported");

  // 5. Idempotency: repeating the same idempotency_key returns already_completed without inserting duplicates.
  const retryStart = await startBatch("batch-key-1", "test-batch.json", 3, 2, 2);
  check(retryStart.already_completed, true);
  check(retryStart.batch.id, start1.batch_id);

  // 6. Exact duplicate detection across option permutations & Tamil NFC/NFD normalization, plus near-match detection.
  const nfdText = sampleText.normalize("NFD");
  const dupCheck = await value(
    "select public.admin_check_import_duplicates($1::jsonb, $2)",
    [
      JSON.stringify([
        {
          row_index: 0,
          grade: 4,
          text: nfdText,
          normalized_hash: jsHash(4, nfdText, ["48 cm", "12 cm", "24 cm", "36 cm"], 2),
        },
        {
          row_index: 1,
          grade: 4,
          text: "ஒரு கூடையில் 25 மாம்பழங்கள் உள்ளன. அதில் 11 பழங்கள் கொடுக்கப்பட்டால் மீதி எத்தனை?",
          normalized_hash: jsHash(4, "ஒரு கூடையில் 25 மாம்பழங்கள் உள்ளன. அதில் 11 பழங்கள் கொடுக்கப்பட்டால் மீதி எத்தனை?", ["12", "13", "14", "15"], 2),
        },
        {
          row_index: 2,
          grade: 4,
          text: "சதுரத்தின் சுற்றளவை கணக்கிடுக.",
          template_id: "test-template",
          template_version: 1,
          parameters: { dimensions: { side: 6 }, sides: 4 },
        },
      ]),
      0.45,
    ],
  );
  check(dupCheck[0].exact_match_bank_id, importedBankId);
  check(dupCheck[1].exact_match_bank_id, null);
  ok(dupCheck[1].near_matches.length >= 1, "Similar-but-distinct question must trigger near-match warning");
  check(dupCheck[2].exact_match_bank_id, null);
  check(dupCheck[2].template_match_bank_id, importedBankId);

  // 7. Concurrent/overlapping import of exact duplicate (permuted options) + valid sibling:
  //    duplicate is skipped cleanly, valid sibling is imported.
  const start2 = await startBatch("batch-key-2", "overlapping.json", 3, 3, 3);
  const retryRows = [
        {
          row_index: 0,
          grade: 4,
          category_id: mathCat.id,
          topic_id: arithTopic.id,
          difficulty: "easy",
          text: nfdText,
          options: ["48 cm", "12 cm", "24 cm", "36 cm"],
          correct: 3,
          explanation: "4 × 6 cm = 24 cm ஆகும்.",
        },
        {
          row_index: 1,
          grade: 4,
          category_id: mathCat.id,
          topic_id: arithTopic.id,
          difficulty: "easy",
          text: "ஒரு கூடையில் 25 மாம்பழங்கள் உள்ளன. அதில் 11 பழங்கள் கொடுக்கப்பட்டால் மீதி எத்தனை?",
          options: ["12", "13", "14", "15"],
          correct: 3,
          explanation: "25 - 11 = 14 ஆகும்.",
        },
  ];
  const chunk2 = await saveChunk(start2.batch_id, 0, retryRows);
  check(chunk2.outcomes[0].outcome, "duplicate");
  check(chunk2.outcomes[1].outcome, "imported");
  await rejects(finishBatch(start2.batch_id), "22023");
  await rejects(startBatch("batch-key-2", "overlapping.json", 3, 3, 3, "b".repeat(64)), "22023");
  await rejects(saveChunk(start2.batch_id, 0, retryRows.slice(1)), "22023");
  check((await saveChunk(start2.batch_id, 0, retryRows)).skipped_chunk, true);
  await rejects(saveChunk(start2.batch_id, 2, [retryRows[0]]), "22023");
  await rejects(saveChunk(start2.batch_id, 1, [retryRows[0]]), "22023");
  // This is different content using identical canonical template parameters.
  const templated = await saveChunk(start2.batch_id, 1, [{
    ...retryRows[1],
    row_index: 2,
    text: "சதுரத்தின் சுற்றளவை கணக்கிடுக.",
    template_id: "test-template",
    template_version: 1,
    parameters: { dimensions: { side: 6 }, sides: 4 },
  }]);
  check(templated.outcomes[0].outcome, "duplicate");
  check(templated.outcomes[0].reason, "Template parameters already exist in this grade.");
  const finished2 = await finishBatch(start2.batch_id);
  check(finished2.status, "partial");
  check(finished2.imported_count, 1);
  check(finished2.duplicate_count, 2);

  // 8. Manual save also enforces exact uniqueness at DB boundary.
  await rejects(
    value(
      "select public.admin_save_bank_question(null,null,null,4::smallint,$1,$2,'easy',$3,$4::text[],3::smallint,$5,null,null,null,null,null)",
      [mathCat.id, arithTopic.id, nfdText, ["48 cm", "12 cm", "24 cm", "36 cm"], "விளக்கம்"],
    ),
    "23505",
  );

  // 9. Archive clears hash (allowing re-import); duplicate check no longer flags it.
  await value("select public.admin_archive_bank_question($1,$2,$3,true)", [
    importedBankId,
    importedDetail.version_id,
    importedDetail.updated_at,
  ]);
  const afterArchiveCheck = await value(
    "select public.admin_check_import_duplicates($1::jsonb, 0.45)",
    [JSON.stringify([{ row_index: 0, grade: 4, text: nfdText, normalized_hash: pgHash }])],
  );
  check(afterArchiveCheck[0].exact_match_bank_id, null);

  // 10. Batch history RPC returns the 2 recorded batches.
  const batches = await value("select public.admin_import_batches(0)");
  check(batches.length, 2);

  // 11. Large-volume benchmark: insert 1,000 synthetic Tamil questions in chunks and time duplicate lookup.
  const bulkRows = [];
  for (let i = 0; i < 1000; i++) {
    bulkRows.push({
      row_index: i,
      grade: 5,
      category_id: mathCat.id,
      topic_id: arithTopic.id,
      difficulty: "medium",
      text: `தொகுதி சோதனை வினா எண் ${i + 1}: ${i + 10} உடன் ${i + 20} ஐக் கூட்டினால் வரும் விடை என்ன?`,
      options: [`${2 * i + 28}`, `${2 * i + 29}`, `${2 * i + 30}`, `${2 * i + 31}`],
      correct: 3,
      explanation: `${i + 10} + ${i + 20} = ${2 * i + 30} ஆகும்.`,
    });
  }
  const bulkStart = await startBatch("bench-batch-1000", "benchmark-1000.json", 1000, 1000, 1000);
  const t0 = performance.now();
  for (let i = 0, c = 0; i < bulkRows.length; i += 200, c++) {
    await value("select public.admin_import_batch_chunk($1, $2, $3::jsonb)", [
      bulkStart.batch_id,
      c,
      JSON.stringify(bulkRows.slice(i, i + 200)),
    ]);
  }
  await finishBatch(bulkStart.batch_id);
  const importMs = Math.round(performance.now() - t0);

  const probeRows = Array.from({ length: 50 }, (_, idx) => ({
    row_index: idx,
    grade: 5,
    text: `தொகுதி சோதனை வினா எண் ${idx + 1}: ${idx + 10} உடன் ${idx + 20} ஐக் கூட்டினால் வரும் விடை என்ன?`,
    normalized_hash: jsHash(
      5,
      `தொகுதி சோதனை வினா எண் ${idx + 1}: ${idx + 10} உடன் ${idx + 20} ஐக் கூட்டினால் வரும் விடை என்ன?`,
      [`${2 * idx + 28}`, `${2 * idx + 29}`, `${2 * idx + 30}`, `${2 * idx + 31}`],
      2,
    ),
  }));
  const t1 = performance.now();
  const benchCheck = await value("select public.admin_check_import_duplicates($1::jsonb, 0.45)", [
    JSON.stringify(probeRows),
  ]);
  const lookupMs = Math.round(performance.now() - t1);
  check(benchCheck.length, 50);
  ok(benchCheck.every((r) => r.exact_match_bank_id !== null), "All 50 benchmark probes must match");

  await db.exec(`
    reset role;
    with rows as materialized (
      select gen_random_uuid() as id, md5(n::text) as code from generate_series(1, 49000) n
    ), content as (
      insert into public.questions(id, grade_id, body)
      select id, 5, 'பயிற்சித் தொகுப்பில் உள்ள வினா ' || code from rows returning id
    ), bank as (
      insert into quiz_private.question_bank(id, grade_id, normalized_hash)
      select id, 5, encode(sha256(convert_to(code, 'UTF8')), 'hex') from rows returning id
    )
    insert into quiz_private.question_versions(question_id, bank_id, grade_id, version, source_type)
    select c.id, b.id, 5, 1, 'legacy' from content c join bank b using (id);
    analyze public.questions;
    analyze quiz_private.question_bank;
    analyze quiz_private.question_versions;
  `);
  const probeText = probeRows[0].text.replace("என்ன?", "எத்தனை?");
  const nearSource = await value("select prosrc from pg_proc where oid = 'quiz_private.bank_near_matches(smallint,text)'::regprocedure");
  const { rows: plan } = await db.query(
    "explain (costs off) " + nearSource.replace(/\bp_grade\b/g, "5::smallint").replace(/\bp_text\b/g, "$1::text"),
    [probeText],
  );
  ok(JSON.stringify(plan).includes("questions_body_trgm_idx"), "Near-match query must use the trigram index");
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${admin}', false)`);
  const nearStart = performance.now();
  const near = await value("select public.admin_check_import_duplicates($1::jsonb, 0.45)", [
    JSON.stringify(probeRows.map((row) => ({ ...row, text: row.text.replace("என்ன?", "எத்தனை?"), normalized_hash: null }))),
  ]);
  const nearMs = Math.round(performance.now() - nearStart);
  ok(near.every((row) => row.exact_match_bank_id === null && row.near_matches.length > 0), "All 50 non-exact probes should yield near matches");

  console.log(
    `Phase 3 database tests passed: ${assertions} assertions (1,000-row chunked import: ${importMs} ms; 50 exact lookups: ${lookupMs} ms; 50 near-match lookups over 50,043 questions: ${nearMs} ms, trigram index verified).`,
  );
} finally {
  await db.close();
}
