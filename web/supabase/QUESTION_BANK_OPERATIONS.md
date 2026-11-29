# Question bank and daily quiz operations

Use this guide with the [phase tracker](../../QUESTION_BANK_PROGRESS_TRACKER.md), which records the original requirements, test evidence, and rollout status.

## Architecture and data

Next.js hosts the protected workspace. The web student client uses `/api/quiz/[grade]` and the Expo client uses the same Supabase quiz RPCs directly. Supabase Auth identifies administrators through `admin_private.members`. Grade assignment, enrollment, and Daily Mathematics attempts keep their existing authenticated workflows.

| Data | Purpose |
| --- | --- |
| `public.grades`, `questions`, `question_options`, `question_solutions` | Shared storage for original question content and exact version-specific choices and explanations |
| `quiz_private.question_bank`, `question_versions`, `question_categories`, `question_topics` | Stable bank ID, version lifecycle, taxonomy, provenance, and duplicate and template fingerprints |
| `quiz_private.import_batches`, `generation_batches`, `question_templates`, `question_review_history` | Confirmed batch results, template settings and approval, reviewer decisions, and lineage |
| `public.daily_quizzes`, `daily_quiz_questions` | One active quiz per grade and Colombo date, with ordered question version IDs and UTC availability |
| `quiz_private.quiz_settings`, `question_reservations`, `quiz_question_snapshots`, `quiz_replacement_flags`, `quiz_correction_audit` | Per-grade rules, future question reservations, publication snapshots, replacement holds, and correction history |
| `quiz_private.job_runs`, `availability_alerts` | Manual and scheduled worker execution history, shortages, and deduplicated stock alerts |
| `quiz_private.quiz_submission_events`, `quiz_option_selections`, `question_reports`, `quiz_request_buckets` | Graded submissions, aggregate option counts, version-linked reports, and shared write limits |

Content is editable while a version is in draft. Corrections to reviewed content create a new version. Scheduled and published quizzes store the exact version and option IDs and their order. Revising the bank leaves an existing snapshot intact. Restrict a scheduled or published quiz by using the review workflow for the affected version. The student fetch and submit RPCs both stop while a replacement flag is open.

## Import and review

1. Open **Bulk Question Import**. Download the [schema v1](/admin/question-import/schema) or [sample v1](/admin/question-import/sample) from the signed-in workspace. Both downloads use the versioned definitions in [schema-v1.ts](../src/lib/question-bank/schema-v1.ts).
2. Upload or paste a JSON object with `schemaVersion: 1` and a `questions` array. Supply grade, Tamil question and explanation, taxonomy, difficulty, four distinct options, and the zero-based `correctAnswerIndex`.
3. Resolve taxonomy mappings, inspect exact duplicates and near-match warnings, then select and confirm the valid rows. Download the validation report for rejected rows. Reopen a batch from history to check the actual outcomes.
4. In **Review and Approval**, filter by grade or batch, inspect the student preview, and verify the answer, explanation, source permissions, Tamil wording, difficulty, and syllabus fit. Edit a draft where needed, then approve with factual verification or reject with a reason. Use bulk review only after checking the selected versions.

The [SQL seed](seed.sql), importer download, and mock quizzes in [web](../src/lib/quiz/mock-content.ts) and [Expo](../../app/src/services/mock-content.ts) are development fixtures. Production content comes from reviewed, authorized imports and approved generated variations.

## Template registry

The [registry](../src/lib/question-bank/templates/registry.ts) combines the arithmetic, measurement, and reasoning modules. Each entry has a stable ID, version, grade and difficulty coverage, taxonomy slugs, and bounded safe parameters. The [engine](../src/lib/question-bank/templates/engine.ts) uses a seeded random generator, runs shared content validation, and limits retries for exhausted parameter spaces.

To add or revise a template, implement it in its subject module and register its stable ID and version. Use the next version for changes affecting generated content. Keep the TypeScript config validator aligned with the server-side metadata and setting validation in [the template migration](migrations/20261129000500_question_generator_and_templates.sql). Exercise minimum and maximum parameters, repeated seeds, difficulty settings, independent answer calculations, unique distractors, Tamil explanations, and shortfalls in [the generator tests](../tests/question-generator.test.mjs).

Open **Question Template Management** to synchronize the registry metadata. Preview the new version, run its multiseed check, and obtain teacher sign-off before approving and enabling that version. Then use **Question Generator** to preview variations by topic or template, replace or remove rows, and export JSON or save a batch to **Review and Approval**. Approving a template establishes its eligibility for replenishment. Each generated question still needs content review.

## Daily quiz and shortage workflow

1. In **Quiz Generation Settings**, set the question count and distributions for each grade. Category and difficulty totals must equal the question count. Topic minimums, topic and template caps, cooldowns, and publication time and zone apply when a quiz is validated. Defaults are 25 questions and Colombo midnight, with a 30-day advance target.
2. In **Daily Quiz Builder**, choose a grade and Colombo date. Auto-fill or select approved questions manually, inspect the distribution and preview, and reorder as needed. Use **Save draft** for work in progress. **Mark ready** validates the draft using publication rules. **Schedule for publication** writes the availability timestamp.
3. Use **Quiz Calendar** to check each grade separately, generate missing dates, replace questions before publication, or cancel a future quiz and release its reservations. The auto-builder uses bounded deterministic search. A permitted same-grade fallback can relax category targets while difficulty quotas, minimums, and caps still apply.
4. Check **Notifications and Alerts** for stock and failed dates. Generate a bounded replenishment batch from approved, enabled templates in the shortage category. The daily cap is 20 per grade and category, or the configured generation cap when lower. Import or author content for pools without an eligible template. Have staff review every generated question.
5. Use **Published Quizzes** for an exceptional correction. Select the exact position and an eligible replacement bank ID, document the reason, and confirm. The correction audit stores the previous snapshot. Saved scores and completed reviews retain their original answers.

The operational target is 2,500 teacher-verified questions per grade, 5,000 total. With balanced pools this supplies up to 100 nonrepeating days at 25 per grade. Use the availability dashboard and review queue to track grade and category gaps. A generated or imported draft contributes to coverage only after approval.

## Environment and security

| Location | Variables and use |
| --- | --- |
| `web/.env.local` or web host settings | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `QUIZ_DATA_MODE` |
| Web server only | `SUPABASE_SECRET_KEY` for privileged student provisioning |
| `app/.env.local` or Expo build variables | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_QUIZ_DATA_MODE` |
| Optional web import controls | `QUESTION_IMPORT_MAX_BYTES`, `QUESTION_IMPORT_MAX_ROWS`, `QUESTION_IMPORT_CHUNK_SIZE`, `QUESTION_IMPORT_SIMILARITY_THRESHOLD` |
| Local release tooling only | `SUPABASE_ACCESS_TOKEN` if using the Supabase CLI or Management API |

Use the same Supabase project on both clients. Configure only a publishable key in the public variables. Keep the Supabase secret and management token in deployment secret storage or ignored local env files with appropriate access. The [web](../.env.example) and [Expo](../../app/.env.example) templates list the supported runtime options.

Private schemas restrict direct reads and writes using grants and RLS. Admin RPCs check the current user against administrator membership and use an empty search path. The student fetch RPC returns question and option data only. A validated submission gets database-scored results and Tamil explanations. Student attempts are limited on the device. Anonymous analytics measure accepted submissions, not unique students.

The database rate-limits new submissions to 600 per quiz per 10-second window and new reports to 20 per quiz question per hour. Identical retries reuse their stored result or report ID without consuming quota. The limits apply to both the Next.js API and direct Supabase clients. No IP addresses are stored. The Cron maintenance pass clears retry keys, answer hashes, and cached individual results after 48 hours and removes expired counters. Aggregate statistics remain. The fixed windows are shared capacity limits, so tune or supplement them with trusted gateway throttling after measuring actual usage. [PostgREST HTTP error mapping](https://docs.postgrest.org/en/v16/references/errors.html)

## Local tests

Run `npm ci`, `npm test`, `npm run lint`, and `npm run typecheck` in `web` and `app`. Run `npm run build` in `web`. Export Expo locally from `app` using `npx expo export --platform all`.

To run all six database suites against a disposable PostgreSQL-compatible instance from the repository root in PowerShell, use the following commands.

```powershell
$testDir = Join-Path ([IO.Path]::GetTempPath()) ('axzell-quiz-db-' + [guid]::NewGuid())
npm.cmd install --prefix $testDir --no-audit --no-fund @electric-sql/pglite@0.3.15
Copy-Item web/supabase/tests/*.mjs $testDir
$supabase = (Resolve-Path web/supabase).Path
foreach ($test in Get-ChildItem $testDir -Filter '*.mjs') {
  node $test.FullName $supabase
  if ($LASTEXITCODE) { throw "Database suite failed: $($test.Name)" }
}
```

Use `QUIZ_SCALE_TEST=1` for the operations suite's synthetic 50,000-question and 50,000-submission run. Use separate database connections for concurrency checks. Verify deployed HTTP throttling, student authentication and reporting on staging, and installed Android and iOS quiz and Daily Mathematics flows before release. The [tracker](../../QUESTION_BANK_PROGRESS_TRACKER.md#evidence-log) records actual local results.

## Rollout and recovery

1. Obtain explicit authorization for production changes. Confirm the intended project, available backup or usable export, and migration history. Rehearse against staging with representative legacy drafts and published records. Confirm there are no duplicate active grade/date rows before adding the unique active-date index.
2. Apply [migrations](migrations) in filename order. Earlier question-bank migrations `20261129000100` through `20261129000500` cover the bank, taxonomy, import and duplicates, review, and templates. Apply `20261129000600` for quiz operations and then `20261129000700` for the public contract, analytics, and security hardening. Run the demo seed only on a disposable development database.
3. Verify migration history, administrator RPC access, anonymous access to only the current published quiz, held and scheduled quizzes, both grades, 20-question history, 25-question submission, request limits, and Daily Mathematics. Release dependent clients after the database contract. Use the project's configured Netlify release process for web.
4. After the worker passes on staging, run [the Cron installer](install-quiz-cron.sql) as the database project owner. Its fixed job name makes reinstallation idempotent. Inspect **Notifications and Alerts** and `quiz_private.job_runs` after the first run. Use the Supabase Cron dashboard to pause the job. Coverage remains dependent on the approved stock for each grade. [Supabase Cron quickstart](https://supabase.com/docs/guides/cron/quickstart)
5. If verification fails after rollout, pause Cron and keep dependent clients at the last verified compatible release. Changes in each migration run inside a transaction. Once live bank or quiz writes have occurred, prefer a reviewed roll-forward that preserves approvals, snapshots, and recorded scores. The [tracker's foundation recovery](../../QUESTION_BANK_PROGRESS_TRACKER.md#recovery) applies only to the isolated foundation before dependent changes.
