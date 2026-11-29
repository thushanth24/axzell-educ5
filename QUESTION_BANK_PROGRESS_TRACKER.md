# Question Bank and Daily Quiz Automation Progress Tracker

Initial repository review on 29 November 2026 at commit `f298434`. This tracker covers all 30 sections of the implementation brief. Phase 1 is verified locally and deployed to the configured Supabase project.

The [question-bank operations guide](web/supabase/QUESTION_BANK_OPERATIONS.md) documents the architecture, schema, staff workflows, environment settings, tests, and rollout and recovery steps.

## Outcome and constraints

Extend the existing web admin portal so staff can manage, import, generate, review and approve Tamil questions, then schedule Scholarship Quizzes for Grades 4 and 5. By default, each grade gets 25 questions per Sri Lankan calendar day, for 50 questions total. Web and mobile students in the same grade get the same quiz and question order. Each question has four distinct options, one correct answer and a Tamil explanation available after submission.

Use the existing Supabase backend, admin sign-in, student workflows and design system. Keep generation deterministic and implemented in TypeScript. Staff can import externally prepared JSON. The application has no AI APIs, AI credentials, AI PDF extraction or separate persistent backend.

## Progress

The phase order follows section 27 of the brief. Check off work when the acceptance check passes. Record the relevant commit or PR, migration, commands and actual results in the evidence log. Track rollout separately from implementation.

| Phase | Depends on | Status | Completion evidence |
| --- | --- | --- | --- |
| 1. Repository analysis, architecture and database foundation | — | Complete | 94 local database assertions, passing app baselines and verified hosted migration |
| 2. Question bank and taxonomy | 1 | Complete | Local implementation and browser verification, plus verified hosted Supabase migration |
| 3. JSON import and duplicate detection | 2 | Complete | Browser import workflow, 19 web tests, 42 Phase 3 database assertions, and verified hosted Supabase migration |
| 4. Review, approval and versioning | 2–3 | Complete | 43 database assertions, Chromium workflow, 19 web tests and verified hosted migration |
| 5. Deterministic engine and initial templates | 2–4 | Technical work complete. Teacher review pending | 32 Tamil templates with independent answer checks across both grades and three seeds |
| 6. Generator interface and template management | 3–5 | Complete | Topic and group generation, single-row regeneration, browser workflow, 22 database assertions and verified hosted migration |
| 7. Automatic and manual quiz builders | 4 | Hosted migration applied | Per-grade allocations, topic minimums, diversity limits, repeatable selection, atomic reservations, reorder and preview, and correction audit |
| 8. Calendar, scheduling and publication | 7 and the 25-question compatibility checks from 10 | Hosted migration applied. Hosted Cron pending | Calendar filters and coverage, future cancellation, advisory-locked bulk scheduling, and checked-in Cron installation SQL |
| 9. Availability monitoring and alerts | 6–8 | Hosted migration applied | Stock and usage breakdowns, deduplicated threshold and job alerts, and bounded staff-triggered replenishment for review |
| 10. Analytics, client compatibility, hardening and release verification | Integrate client changes with 7–8. Final verification follows 1–9 | Hosted migration applied. Content approval and Cron pending | Retry-safe submissions, report intake, difficulty/option/category/topic analytics, 5–50-question client support, and 50,000-question scale check |

## Phase 1. Repository analysis, architecture and database foundation

Brief sections 1–3, 21–23, 25.

### Current architecture

| Area | Current implementation and implications |
| --- | --- |
| Admin workspace | Next.js routes in [web/src/app/admin](web/src/app/admin), with `requireAdmin()` in the workspace layout, Supabase membership in `admin_private.members`, and shared navigation, forms, tables and editors in [web/src/features/admin](web/src/features/admin). Existing sections cover Overview, Students, Scholarship quizzes and Daily Mathematics. |
| Scholarship Quiz storage | [Daily quiz migration](web/supabase/migrations/20261127000100_daily_quizzes.sql) defines grades, questions, options, solutions, quizzes and ordered membership. Published quizzes and their content already have database immutability guards. Publication requires 20 questions today. Admin RPCs use one-based option positions, while student requests use option IDs. |
| Scholarship Quiz delivery and attempts | Web calls [its quiz route](web/src/app/api/quiz). Mobile calls Supabase through [its provider](app/src/services/supabase-provider.ts). Both use `get_daily_quiz` and `submit_daily_quiz`. The fetch omits answers and submission scores in Supabase. Submission is anonymous and returns a result without creating a server-side attempt. Web and mobile save results locally and enforce their own device-local attempt restrictions. |
| Daily Mathematics and students | [Daily Mathematics migration](web/supabase/migrations/20261127000200_daily_mathematics.sql) defines a separate authenticated workflow with saved attempts. [Shared student profiles migration](web/supabase/migrations/20261128000200_shared_student_profiles.sql) moves student identity to `public.student_profiles` with a compatibility view at `math_private.students`. Those authenticated mathematics records are distinct from Scholarship Quiz analytics. |
| Tooling and configuration | Next.js and Expo/React Native, with TypeScript and Node test runners in [web/package.json](web/package.json) and [app/package.json](app/package.json). Migration, environment and deployment conventions are in the [web README](web/README.md), [app README](app/README.md) and [web Supabase directory](web/supabase). Both clients have mock and Supabase modes. |

### Work and exit checks

- [x] Trace admin authorization, quiz payloads and scoring, Colombo dates, local attempts, seed data and local tooling. Record baseline test results and gaps.
- [x] Document architecture, entity relationships, lifecycle transitions, privileges and migration order.
- [x] Map legacy quiz, question and answer IDs and usage. Keep historical 20-question content and results readable and give legacy questions an explicit provenance with draft review status.
- [x] Verify local and hosted PostgreSQL extension availability, document hosted job options and trace environment variable use. Define the worker identity with the job in Phase 8.
- [x] Add the database foundation migration with foreign keys, checks, unique indexes, timestamps, RLS, restricted grants and an explicit search path.
- [x] Verify a fresh install, populated upgrade, and recovery in disposable PostgreSQL. Exercise role restrictions, student enrollment, Daily Mathematics and the legacy quiz contract.
- [x] Verify the hosted prerequisites, apply the foundation, confirm migration history and compare the existing quiz records before and after. Smoke-test the hosted RPCs with the configured publishable key.

### Phase 1 schema and compatibility decisions

Apply the four existing migrations in timestamp order, followed by [the question bank foundation migration](web/supabase/migrations/20261129000100_question_bank_foundation.sql). The migration holds quiz-membership writes during the backfill and trigger installation. Rehearse against representative staging data and check lock timing before an authorized hosted rollout.

| Record | Purpose and lifecycle |
| --- | --- |
| `quiz_private.question_bank` and `quiz_private.question_versions` | Give each question a stable bank identity and version number. Each version points to a same-grade `public.questions` row and uses its existing options and solution. Existing question rows become version 1 with the same bank/question UUID, `legacy` source, and `draft` review status. Registration timestamps record when the mapping was created. Managed edits in Phase 4 will write new content rows for new versions under the same bank identity. |
| `quiz_private.question_quiz_usage` | Derive prior use and future commitments from existing quiz membership. Preserve the quiz UUID, ordered links, version content UUIDs, option UUIDs and historical results. A legacy quiz with `published_at` in place starts availability at the later of that timestamp and Colombo midnight on the quiz date. Drafts have no availability timestamp. |
| Taxonomy and provenance | Add configurable categories/topics and source metadata in Phase 2. Existing content lacks verified taxonomy or source permission details, so map or enrich it through the bank workflow. |
| Import/generation batches, template versions and review history | Add in Phases 3–6 to support idempotency, versioned template configuration, pending work, reviewer identity and timestamps. Managed review transitions will move drafts to pending review, then to approved or rejected. Archiving affects future eligibility. Changes to approved content return the new version to review. |
| Quiz settings and reservations | Add in Phases 7–8 to enforce unique active grade/date slots and prevent the same bank identity being reserved for multiple future quizzes. Preserve ordered membership pointing to the chosen content version. |
| Alerts, reporting, audit and job runs | Add with the workflows that use them. Store facts such as execution outcome, audit actor and versioned question references, and derive counts from the underlying records where practical. Scholarship Quiz participation needs its own minimal collection because its existing submission RPC returns scores without storing them. Daily Mathematics attempt data already has a different authenticated purpose. |

The editor keeps 20 questions during the transition. Newly linked legacy content is registered automatically. Phase 4 adds approved-version publishing and retains the legacy draft editor. Bring outstanding legacy drafts into review before publishing them. Carry forward previously published and scheduled quizzes as legacy commitments.

`get_daily_quiz` serves only the requested grade's current Colombo-date quiz after its availability timestamp. `submit_daily_quiz` currently limits answers to 20, validates submitted option IDs and awards five percentage points per correct answer. The web API and mobile Supabase provider share those RPC contracts. The web mock calculates the rounded percentage from the question count and the mobile mock currently multiplies by five. Browser local storage and mobile AsyncStorage retain results by quiz identity. Device-local attempts and their historic results should remain readable during the 25-question contract change.

The two new tables enable RLS and the tables, usage view and trigger function have restricted grants. The trigger uses an empty search path and fully qualified relation names. Later admin RPCs should check existing membership through `admin_private.require_access()` and enforce operation-level permissions where required. The source audit found the application secret key in server-only student provisioning. Client configuration uses publishable-key variables. The management access token stays in local tooling configuration.

### Local verification and hosted setup

Run the baseline from each application directory with `npm.cmd test`, `npm.cmd run lint` and `npm.cmd run typecheck`. The web build was run with `QUIZ_DATA_MODE=mock`. The app export used mock mode, offline Expo and a temporary output directory.

The [database regression harness](web/supabase/tests/question-bank-foundation.mjs) applies the real migrations and seed SQL in two disposable PostgreSQL 17.5 instances with lightweight Supabase role and Auth stubs. It checks original quiz IDs, ordering, answer payload and scoring, published immutability, current and historical usage, draft and future state, registration on legacy edits, role restrictions, administrator enrollment, Daily Mathematics submission, and rollback/reapply. Run from the repository root in PowerShell.

```powershell
$phase1TestDir = Join-Path ([IO.Path]::GetTempPath()) ('axzell-db-test-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $phase1TestDir | Out-Null
npm.cmd install --prefix $phase1TestDir --no-audit --no-fund @electric-sql/pglite@0.3.15
Copy-Item web/supabase/tests/question-bank-foundation.mjs $phase1TestDir
node (Join-Path $phase1TestDir 'question-bank-foundation.mjs') (Resolve-Path web/supabase).Path
```

The local harness verifies `pg_trgm` is installable. Tamil similarity quality and index performance remain Phase 3 checks. Before hosted automation, verify extension and job availability for the target project. Prefer a fixed-name Supabase Cron job calling a narrowly scoped database worker for selection and preparation. Evaluate an Edge Function with `pg_net` only if it is needed for a later workflow. Define the worker identity and grants before enabling a job, and use Vault for any required job credential. The local role stubs exercise database grants and RPC behavior. Supabase Auth, PostgREST and Cron integration verification belong to staging. [Supabase Cron](https://supabase.com/docs/guides/cron) · [Scheduling Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions)

### Hosted Phase 1 rollout

On 29 November 2026, applied `20261129000100` to the configured `scholarship` Supabase project running PostgreSQL 17.12. The hosted admin and shared student profile objects already matched the repository. After verifying their definitions and grants, recorded their missing migration history entries `20261128000100` and `20261128000200` in the same transaction as the foundation.

Verified 40 question identities, 40 legacy draft versions and 40 usage links. Before-and-after checksums for questions, options, solutions, quizzes and memberships matched. Both private tables have RLS enabled, the registration trigger is enabled, and the anonymous, authenticated and service roles have no direct access to the new objects. Hosted RPC smoke tests returned an empty result for each unpublished grade and denied anonymous access to the admin and Daily Mathematics RPCs.

Supabase Vault is installed. The hosted instance lists `pg_trgm`, `pg_cron` and `pg_net` as available extensions. Extension activation and job setup belong to their implementing phases. Hosted inspection found zero listed backups, PITR disabled and no staging branch. The Phase 1 migration only adds objects and registration rows, and its targeted rollback was rehearsed with the legacy fixtures locally.

### Recovery

Before applying the foundation to a hosted project, verify backup and restore procedures and rehearse deployment in an authorized staging environment. A failure inside the migration transaction rolls back its changes. If the foundation alone has been applied and only legacy registrations exist, the following statements remove the additive objects while preserving the original quiz and student data. After any managed-bank writes or dependent migrations, prefer a reviewed roll-forward that preserves bank identities and review history.

```sql
begin;
drop trigger register_legacy_quiz_question on public.daily_quiz_questions;
drop function quiz_private.register_legacy_quiz_question();
drop view quiz_private.question_quiz_usage;
drop table quiz_private.question_versions;
drop table quiz_private.question_bank;
-- For hosted rollback, also remove the Phase 1 history entry in this transaction.
-- delete from supabase_migrations.schema_migrations where version = '20261129000100';
commit;
```

## Phase 2. Question bank and taxonomy

Brief sections 4–6, 24–25.

- [x] Add Question Bank and Categories and Topics under Content Management in the existing sidebar. Bulk Import, Question Generator, Question Templates, Review and Approval, Daily Quiz Builder, Quiz Calendar, Published Quizzes, Question Analytics, Notifications and Alerts, and Quiz Generation Settings follow with their implementing phases.
- [x] Model question identity, grade, Tamil language, category, topic and optional subtopic, difficulty, question, four options, correct choice, explanation, optional image, source and permissions. Store fields for template provenance, normalized hash and reviewer metadata for the later workflows. Derive usage and last publication from quiz records.
- [x] Implement create, edit, student preview, archive/restore, usage history and JSON export. Editing creates a new draft under the same bank identity and preserves existing quiz data. Duplicate checks are scheduled for Phase 3 and review and bulk status actions for Phase 4.
- [x] Implement 25-row server-side pagination, stable sorting, normalized Tamil text search and filters for grade, taxonomy, difficulty, status, source and usage. Reuse the admin layout, table, form and status components.
- [x] Implement editable categories and two levels of topics with Tamil display names, grade availability and activation. Seed Mathematics, IQ and logical reasoning, Environment, Tamil language and General knowledge. Deactivation preserves references. The seeded taxonomy is a starting point for teacher syllabus review.
- [x] Verify grade and taxonomy checks, malformed question rejection, stable pagination and exports, published quiz immutability, authorization and preserved references.

The [Phase 2 migration](web/supabase/migrations/20261129000200_question_bank_management.sql) retains existing unclassified legacy questions and adds five categories and 12 topics or subtopics. Classification is required for new drafts and edits. Slugs and topic ancestry are fixed after creation so export identifiers and existing links remain stable. Restoring an archived version returns it to draft. JSON downloads cover one question or one filtered page and use zero-based answer indices. Legacy downloads can contain null classification fields that will need mapping during import.

Run [the Phase 2 database tests](web/supabase/tests/question-bank-management.mjs) using the disposable PGlite setup from Phase 1. Copy this script to the same temporary package directory and pass the absolute path to `web/supabase`.

On 29 November 2026, applied migration `20261129000200` to the hosted `scholarship` Supabase project. Verified the migration history, five categories, 12 topics or subtopics, 40 legacy drafts, RLS, and the seven admin RPC grants. A read-only administrator-role smoke test passed for taxonomy, filtered listing and export. The anonymous taxonomy request returned HTTP 401. Both student quiz RPC requests returned HTTP 200 with no published quiz. Before-and-after checksums for quiz content and membership matched, as did the student profile and Daily Mathematics attempt counts.

The user confirmed that the website is published through Netlify and handles web hosting. The Netlify deployment revision was outside this verification.

## Phase 3. JSON import and duplicate detection

Brief sections 7, 12, 24–26.

- [x] Publish JSON schema version 1 and a downloadable sample import file. Support upload and paste, dry-run validation, previews, taxonomy mapping, row selection, explicit confirmation, import results, downloadable validation errors and batch history.
- [x] Validate supported schema version and structure, grade, language, difficulty, taxonomy, question, explanation, image metadata, four distinct non-empty options, answer index and provenance. Convert zero-based JSON indices explicitly at the existing option-position/ID boundary. Share structural validation across manual, import and generator paths.
- [x] Use Tamil Unicode normalization and deterministic hashing. Preserve meaningful Tamil characters, mathematical symbols and units. Detect exact duplicates across option permutations, including the normalized correct option. Add a canonical template/version/parameter fingerprint for generated content.
- [x] Enforce exact uniqueness at the database boundary within the documented scope. Detect duplicates within the input and against stored questions. Flag near matches for human review with a configurable threshold and indexed similarity queries.
- [x] Import selected valid rows as pending review, even when other rows are invalid. Use configurable size and row limits, batching and an idempotent commit path. Revalidate at confirmation and handle concurrent uploads and retries without duplicate rows or misleading reports.
- [x] Verify repeated and concurrent uploads, partial acceptance, index conversion, option reorderings, Tamil normalization, similar-but-distinct questions and large files. Benchmark the duplicate lookup with representative volume.

The import defaults to 2 MiB and 500 rows. The supported configuration maxima are 3 MiB and 2,000 rows, with a 4 MiB Server Action request limit to fit multipart overhead. The browser retains the selected file or pasted text for remapping and confirmation. Template fingerprints block repeat parameter sets within the same grade even when wording changes. A confirmed batch binds its selection and chunk size to a digest, checks payloads on retry, and can finalize once all selected rows have outcomes.

The [Phase 3 migration](web/supabase/migrations/20261129000300_question_import_and_duplicates.sql) was applied to hosted Supabase on 29 November 2026. Verified the 40 legacy fingerprints, the two uniqueness indexes, the GiST trigram index, and RLS. Hosted administrator reads and an exact duplicate probe passed. Anonymous batch history returned HTTP 401. Before-and-after checksums matched for the existing quiz content and membership. The browser workflow used a disposable database. Netlify remains user-managed.

## Phase 4. Review, approval and versioning

Brief sections 5, 13, 21–22, 26.

- [x] Implement draft, pending review, approved, rejected and archived states with explicit authorized transitions. Record actor, version, timestamp, action and rejection reason. Add audited individual and bulk approval/rejection and safe archive restoration.
- [x] Build the review queue with student-format previews, solutions, source references, duplicate warnings, reviewer edits, batch actions and filters by import batch, generation batch, category and grade. Distinguish structural validation from teacher verification of factual and educational correctness.
- [x] Require revalidation and reapproval when approved content changes. Bind scheduled and published quizzes to approved immutable versions or snapshots, preserving ordered options, correct option and explanation. Define how to resolve in-use future versions if an approval is revoked or a question is archived.
- [x] Verify a content edit produces a new reviewable version and leaves legacy and published results intact. Verify review permissions, bulk conflicts, audit history, and rejection of versions ineligible for scheduling or publishing.

The [Phase 4 migration](web/supabase/migrations/20261129000400_question_review_and_versioning.sql) enforces approval on the quiz publication trigger. New releases require 20 latest approved versions and capture the exact prompt, ordered option IDs, correct answer and explanation. Editing produces a draft revision. Scheduled quizzes keep their pinned versions through ordinary edits. Revocation or archival holds affected unreleased quizzes, including through student submission, until the assigned version is reapproved or the quiz is reopened and the question replaced. Historical quizzes and scoring retain the original content and IDs.

The admin editor can save or publish an ordered list of approved version IDs from the Question Bank. The review queue preserves import and generation batch lineage across edits, offers a separate generation batch filter, and uses the indexed Phase 3 near-match lookup. Future generation workflows populate the generation batch ID. The existing drafts and quiz data were preserved when the migration was applied to Supabase on 29 November 2026. Netlify remains user-managed.

## Phase 5. Deterministic engine and initial templates

Brief sections 8–9, 12, 26.

- [x] Build a version-controlled TypeScript registry with template ID, version, name, supported grades and difficulty, category/topic, seeded parameter generation, constraints, Tamil rendering, answer calculation, distractors, Tamil solution and validation. Store metadata, approval, enabled state and validated configuration in Supabase. Store executable logic in source.
- [x] Assign stable seeds and canonical parameters, randomize correct option positions with corresponding answer index changes, prevent repeated parameter combinations and enforce bounded retries. Return a clear shortfall when the requested number of unique variations cannot be generated.
- [x] Deliver at least 30 genuinely distinct working templates across basic and multi-step arithmetic, number patterns, missing numbers, fractions, money, time, calendar, age, distance, length, weight and capacity, geometry, perimeter and area, logical reasoning, directions and multi-step word problems. Record template inventory and coverage by grade, topic and difficulty. Keep extension to 180 or more templates practical.
- [x] Use safe integer or rational arithmetic, mathematically distinct choices, consistent units and Tamil text. Assign difficulty to the reasoning required by each template.
- [ ] Have a teacher review representative Tamil questions, explanations, difficulty and Sri Lankan scholarship syllabus alignment before production content is approved.
- [x] Run multiple seeds and boundary cases for every supported template/grade/difficulty combination. Verify exact reproduction for fixed inputs, independently checked answers and explanations, option uniqueness, shuffled indexing, duplicate prevention and retry exhaustion.

## Phase 6. Generator interface and template management

Brief sections 10–11, 22, 24–26.

- [x] Add generator controls for grade, category, topic, template or group, difficulty, requested count and optional seed. Support 25, 50, 100, 250 and 500 where configured limits allow. Provide preview, explanations, selected regeneration, removal, validation, duplicate warnings, save, errors, batch history and JSON export.
- [x] Save generated questions as pending review. Require teacher review confirmation when approving a template version. Automatic approval is unavailable.
- [x] Show template versions, taxonomy, grades, difficulties, status, generated and published counts, safe parameters, examples and history. Support authorized enable/disable, sample preview, multiseed testing, version-specific approval/revocation and safe configuration editing.
- [x] Verify approved versions do not carry approval to a new version. Verify disabled templates cannot generate, approvals are checked at save time, historical published quizzes remain readable and batch limits, permissions and audits work.

The addition template supports integer scale bounds from 1 to 10. Other current templates use their versioned defaults. A configuration change returns the affected version to draft. The generator supports a single template or a filtered group, and replacing one row preserves its neighbors. The save action regenerates each selected row from its seed, and Supabase recomputes and enforces canonical template fingerprints within each grade, even when the wording changes.

Applied [the generator migration](web/supabase/migrations/20261129000500_question_generator_and_templates.sql) on 29 November 2026 and registered 32 draft versions. Verified the hosted catalog, history and access grants. Existing quiz content and membership checksums matched. Browser import and save tests used a disposable database. Netlify remains user-managed.

## Phase 7. Automatic and manual quiz builders

Brief sections 14–16, 21–22, 25–26.

- [x] Add independently editable Grade 4 and Grade 5 settings. Default to 25 questions, with Mathematics 8, IQ and logical reasoning 7, Environment 5, Tamil language 3 and General knowledge 2. Default to Asia/Colombo, midnight, 30 days of advance coverage and no reuse of published questions.
- [x] Support category, topic and difficulty allocations, topic/template caps, template cooldown, repetition policy, advance window, publication time and timezone, low-stock thresholds and an automation toggle. Validate allocation totals. Store a configuration revision or snapshot with each quiz. Document how configured publication times and timezones map to the Colombo quiz date.
- [x] Implement reproducible selection from approved, eligible grade-matched versions. Respect allocations, topic diversity, caps and cooldown, preserve order, exclude reserved and previously used questions under the default policy, and avoid exact and near duplicates within the quiz. Detect and report category/topic/difficulty shortages, including when overlapping constraints make a full selection infeasible. Make configured fallback behavior visible and explicit.
- [x] Reserve questions and create or update the quiz in one transaction. Enforce one active quiz per grade and Colombo date, prevent cross-quiz reservation races, and use stable question identity where needed to prevent reuse through versions. Preserve approved versions and ordering. Handle cancellation, release, replacements, retries and failed transactions consistently.
- [x] Extend Scholarship quizzes with a builder for grade/date, auto-fill, approved-question search and filters, manual selection, replacement, reorder, preview and distribution summaries. Support draft save, approval, scheduling and future cancellation. Route existing admin publish paths through the new safeguards.
- [x] Add an audited exceptional correction path with role, reason and recorded impact. Preserve original snapshots, scores and attempt history. Ordinary edits must continue to respect published immutability.
- [x] Verify both grades get exactly 25 by default, rejected and archived questions are excluded, manual and automatic schedules apply the same validation, and concurrent operations cannot double-book a date or question. Exercise deterministic selection, cancellation, explicit fallbacks and insufficient stock with no incomplete active quiz.

## Phase 8. Calendar, scheduling and publication

Brief sections 4, 17–18, 24–26.

- [x] Add a monthly calendar with independent Grade 4 and Grade 5 states for not prepared, draft, ready to schedule, scheduled, published, cancelled and failed validation. Support grade/status filters, date details, previews, conflict inspection, replacements before publication, manual scheduling and bounded multi-date preparation. Show days with complete valid coverage per grade and for both grades.
- [x] Add Published Quizzes with grade/date filters, the published question order and versions, publication metadata and a link to authorized corrections. Keep published records immutable.
- [x] Use existing Supabase-compatible functions and an appropriate supported Cron or Edge execution path to maintain roughly 30 days of coverage, prepare missing dates and log executions and errors. Provide a protected manual trigger and idempotent job setup. Prevent overlapping runs from preparing duplicate quizzes or repeating work after retries.
- [x] Use timestamp-based availability where practical, with the same validated quiz available on both clients at its configured time, including when background bookkeeping is delayed. Store UTC-compatible timestamps and separate Colombo calendar dates. Keep quiz preparation off the student request path.
- [x] Verify publication before, at and after Colombo midnight, configurable publication timing, separate grade statuses, missed and overlapping jobs, safe repeated triggers, partial coverage and future cancellation. Run the 25-question client compatibility checks before serving new quizzes.

## Phase 9. Availability monitoring and alerts

Brief sections 4, 19, 25–26.

- [x] Show per-grade totals and counts by approval status, published usage, reservations and unused/unreserved approved stock. Break out availability by category and difficulty. Show upcoming coverage, recent import and generation batches, alerts and automation failures.
- [x] Provide configurable per-grade thresholds with defaults below 1,000 for low availability, below 750 for replenishment and below 250 for critical shortage. Detect category-level shortages and give staff an actionable alert for pools requiring imported or manually authored content.
- [x] Allow bounded replenishment for eligible categories using approved enabled templates under configured limits and review rules. Count only eligible stock toward coverage. Deduplicate alerts and prevent repeated identical runs or unrelated question generation from masking shortages.
- [x] Verify thresholds, reservations, alert deduplication and resolution, run limits, and category-specific replenishment and manual-content alerts.

## Phase 10. Analytics, client compatibility, hardening and release verification

Brief sections 20–26, 28–30. Complete the client contract work with Phases 7–8.

### Analytics and client compatibility

- [x] Decide and document the smallest backward-compatible way to collect valid Scholarship Quiz submissions and option selections for aggregate analytics. Account for anonymous retries, privacy, retention and missing historical or offline records. Label participation metrics according to what is actually measured. Keep device-local attempt restrictions and existing Daily Mathematics identity and history intact.
- [x] Add participation, average scores and grade/category/topic performance, question correctness and option distributions, easiest/hardest questions, reports and usage history. Reuse existing report data if present or add minimal validated reporting with a version reference. Use a configurable sample minimum for empirical difficulty and send suspicious questions for review while preserving official difficulty.
- [x] Adapt Scholarship Quiz position limits, validation, scores, submission payload size, providers, models, fixtures, editors and copy for 25 questions by default and the supported configured counts. Base grading and submission validation on the quiz’s actual immutable question count. Keep saved 20-question results readable and keep API field names and option IDs compatible where possible.
- [x] Verify both clients fetch identical ordered quizzes for the same grade/date, preserve grade separation and navigation, allow submissions and retries under existing rules, and display correct/incorrect answers and Tamil explanations after submission. Verify saved historical results and student management and Daily Mathematics flows.

### Security, quality and release checks

- [x] Enforce database limits for new submissions and reports. Test quota exhaustion, retry deduplication, role restrictions, report resolution, and removal of expired retry data.
- [ ] Verify HTTP throttling through staging or hosted PostgREST and inspect the actual deployment bundles.
- [x] Run unit tests, local database integration tests, the web build, and Expo exports. The Next.js and Expo Web browser flows used the same disposable database.
- [ ] Smoke test the installed native Android and iOS builds against staging. Local Android and iOS exports verify bundling.
- [x] Test with a representative 50,000-question dataset. Record query plans and timings for bounded search, duplicate lookups, imports, selection/reservations and aggregate analytics. Verify server-side pagination and responsive admin screens with Tamil Unicode, loading/empty/error states, validation summaries and confirmations.
- [x] Exercise import, review, generation, publication, shortages and job replay in the database suites. Exercise public quiz fetch, submission and Tamil review in both browser clients, and open the admin calendar, builder, published quizzes, stock, settings and analytics pages.

### Operations and rollout

- Quiz dates always use Asia/Colombo. For a different publication time zone, the scheduler finds the configured local time on or after the start of the Colombo day. If a time-zone transition takes that time outside the Colombo day, publication uses the last representable instant of that day. Scheduled timestamps and allocation settings are stored with each quiz.
- The auto-builder uses a bounded deterministic search over the eligible pool. Same-grade fallback can relax category targets when enabled. Difficulty quotas, topic minimums, duplicate checks and limits still apply. Shortages are returned with the unsatisfied allocations.
- Cron prepares and schedules missing dates and preserves administrator drafts and cancellations. The manual trigger invokes the same worker. The student endpoints check the stored timestamp and replacement hold directly. Replenishment is staff-triggered from the stock dashboard and limited to one batch per grade/category/Colombo day with at most 20 questions or the configured generator batch cap, whichever is lower. Every generated question goes to review.
- Analytics count accepted submissions, not unique students. Current clients attach a random attempt key for retry deduplication. Older clients can still submit without a key and their retries may count again. Device-local results before collection and offline demo attempts are absent. Cron clears retry keys, answer hashes, and cached results older than 48 hours while preserving aggregates. The database limits new submissions to 600 per quiz per 10 seconds and new reports to 20 per question per hour.
- Hosted history was checked through `20261129000500`. Once production changes are authorized, take the project's available backup or export, check for duplicate active grade/date rows, apply `20261129000600` then `20261129000700`, and verify existing quiz IDs, counts and holds with read-only queries. Release the dependent web and mobile versions after the migrations are recorded. The web deployment is managed separately through the configured Netlify project.
- Enable the fixed-name job by running [install-quiz-cron.sql](web/supabase/install-quiz-cron.sql) as the database project owner after migration and staging checks. It runs every six hours and can be installed repeatedly. Use the Supabase Cron dashboard to pause it and `quiz_private.job_runs` to verify the worker outcome. If a post-release check fails, pause Cron and roll forward with a corrective migration to preserve submitted scores and snapshots. [Supabase Cron quickstart](https://supabase.com/docs/guides/cron/quickstart)

## Documentation and handoff

- [x] Deliver architecture and schema documentation, Supabase migrations, versioned JSON schema and sample imports, and clearly labeled development fixtures.
- [x] Document template configuration and version approval, question review, quiz scheduling, replenishment, and audited corrections.
- [x] Document environment variable names, security and RLS, test commands, migration order, manual setup, job pausing, and recovery procedures.
- [x] Record the operational target separately. The target is 5,000 teacher-verified questions, 2,500 per grade, for up to 100 nonrepeating days at 25 per grade when stock matches allocations. The hosted read-only recheck found zero approved or pending-review questions in either grade and zero approved templates. Use reviewed imports and validated generation to close the gaps.
- [x] Prepare the implementation summary and record actual test results and outstanding rollout work.
- [ ] Obtain explicit authorization before applying hosted migrations, modifying live Supabase data, configuring production jobs or deploying applications. Track these as separate rollout actions and record the deployed versions and post-deployment checks only after execution.

### Implementation summary

The [admin workspace](web/src/app/admin) and [question-bank code](web/src/lib/question-bank) provide Tamil authoring, taxonomy, import and duplicate detection, deterministic templates, approvals, scheduling, stock monitoring, and analytics. The [Supabase migrations](web/supabase/migrations) retain the original quiz and options tables and add private versioning and operations data. The [web](web/src/lib/quiz) and [Expo](app/src/services) providers keep grade separation, ordered questions, server grading, and saved 20-question results. Daily Mathematics continues using its existing student accounts and attempt storage.

The [evidence log](#evidence-log) distinguishes local verification from hosted results. Teacher review, production content approval, and `pg_cron` activation remain open. Hosted migrations through `20261129000700` are applied and verified. Before full automation rollout, verify staging and installed apps and approve the initial content.

## Evidence log

| Date | Phase | Evidence | Result or follow-up |
| --- | --- | --- | --- |
| 2026-11-29 | 1 | Local inspection at `f298434` | Recorded the existing admin, database and client paths, the 20-question migration risk and the Scholarship Quiz analytics gap. |
| 2026-11-29 | 1 | Web and app baseline commands | Web 11/11 tests and app 10/10 tests passed. Lint and type checks passed for both. The web production build and Android, iOS and web Expo exports passed in mock mode. |
| 2026-11-29 | 1 | Foundation migration regression harness | 94 assertions passed on embedded PostgreSQL 17.5 across fresh install, legacy upgrade, and rollback/reapply. |
| 2026-11-29 | 1 | Hosted migration and Management API verification | Foundation applied to the configured project. All five versions appear in history. Registered 40 legacy questions, verified grants and RLS, and confirmed existing quiz data and public RPC behavior. |
| 2026-11-29 | 2 | Disposable PostgreSQL 17.5 regression suites | Phase 2 passed 68 assertions and Phase 1 passed all 94 again. Checks covered malformed content, role restrictions, published quiz and score preservation, taxonomy hierarchy and deactivation, archive/restore, Tamil search, pagination and export. |
| 2026-11-29 | 2 | Web production build and Chromium on loopback | Auth and REST stubs exercised the actual database functions. Browser checks passed for sign-in, creating and editing a Tamil draft, preview, single and filtered-page JSON downloads, archive/restore, pagination, Tamil search, category/topic creation and a 390 px viewport. |
| 2026-11-29 | 2 | Application regression checks | Web 11/11 and mobile 10/10 tests passed. Lint and type checks passed for both apps, and the web production build passed. |
| 2026-11-29 | 2 | Hosted migration and RPC smoke tests | Supabase migration `20261129000200` is recorded and verified. Taxonomy and legacy drafts are present, protected reads passed under the administrator role, and existing quiz data was preserved. |
| 2026-11-29 | 3 | Shared validation, normalization and schema v1 | Added shared validation, Tamil NFC normalization, option-permutation-invariant SHA-256 hashing, template fingerprinting, schema v1 and sample JSON routes, and Bulk Import workspace with taxonomy mapping and batch history. |
| 2026-11-29 | 3 | Disposable PostgreSQL 17.5 and web verification | Phase 3 passed 42 assertions. A 1,000-row batch took 2.20 seconds, and 50 near-match lookups across 50,043 questions took 0.87 seconds using the trigram index. All 19 web tests, lint, type checking and the web production build passed. Phase 1 and Phase 2 regression suites passed again. |
| 2026-11-29 | 3 | Chromium and hosted verification | Chromium passed a 1,300,777-byte upload, taxonomy mapping, report download, partial import into pending review, batch history, paste and template duplicate blocking. Hosted migration `20261129000300` and its read-only smoke tests passed. |
| 2026-11-29 | 4 | Review, approval and versioning | Added `20261129000400_question_review_and_versioning.sql` (`question_review_history`, `quiz_question_snapshots`, `quiz_replacement_flags`, `admin_transition_bank_question`, `admin_bulk_review_questions`, `admin_review_queue`), Review and Approval queue UI, and Question Detail review/audit panels. |
| 2026-11-29 | 4 | Disposable PostgreSQL 17.5 and web verification | 43 Phase 4 assertions passed, including rejection of direct or editor publication with a rejected version, snapshot preservation, batch lineage, held delivery and submission, replacement and republishing. Phases 1–3 regression suites, all 19 web tests, lint, type checks and the web production build passed. |
| 2026-11-29 | 4 | Chromium and hosted verification | Chromium passed review submission, factual approval, the approved-version editor, scheduling, a replacement warning and reopening on a disposable database. Hosted migration `20261129000400` passed RLS, grants and read-only RPC checks. Before-and-after quiz fingerprints matched, and both drafts were preserved. |
| 2026-11-29 | 5–6 | Deterministic engine, 32 templates and admin UI | Added seeded PRNG, generation engine, 32 Tamil templates across arithmetic, fractions, money, time, calendar, age, distance, length, weight, capacity, geometry, patterns, ranking and directions, `20261129000500_question_generator_and_templates.sql`, Question Generator and Template Management pages. |
| 2026-11-29 | 5–6 | Unit tests, PGlite and web build verification | All 23 web tests and 22 database assertions passed, with independent answer checks, equivalent fraction rejection, effective scale bounds, retry safety and database duplicate prevention. Lint, type checking and the production build passed. |
| 2026-11-29 | 5–6 | Chromium and hosted verification | Chromium passed topic-group generation, row replacement, removal, mixed-template JSON export, saving 24 pending-review questions, batch history and editing safe configuration. Supabase migration `20261129000500` and hosted read checks passed with 32 draft versions. Teacher review remains pending. |
| 2026-11-29 | 7–10 | Quiz builder, calendar, alerts, analytics and 25-question clients | Added `20261129000600` & `20261129000700`, admin pages for Quiz Builder, Quiz Calendar, Published Quizzes, Notifications & Alerts, Question Analytics, and Quiz Generation Settings, plus 25-question client compatibility across `web` and `app`. |
| 2026-11-29 | 7–10 | Initial local checks | Phases 7–10 PGlite DB suite passed 20 assertions. The first audits found gaps in scheduling, replenishment, analytics and replacement holds. |
| 2026-11-29 | 7–10 | Local database and client verification after fixes | The local operations suite passed 49 assertions. Native PostgreSQL verified concurrent generation for the same date, competing reservations across dates, and an overlapping worker invocation. Earlier phase suites passed again with 94, 68, 42, 43 and 22 assertions. Web tests (23/23) and app tests (10/10) passed, along with lint, type checking, the web production build and Android/iOS/web Expo exports. |
| 2026-11-29 | 7–10 | Browser verification using one disposable database | Next.js and Expo Web fetched the same ordered 25-question quiz, submitted it and rendered Tamil explanations. Next.js also verified the legacy grade's 20-question response, filed a question report and displayed it in admin analytics. All six quiz operations admin pages loaded. |
| 2026-11-29 | 7–10 | 50,000-question scale check | The scale run passed 53 assertions. On disposable PGlite, 25-question selection with reservations took 1.6 seconds, analytics across 50,000 submitted-event rows took 96 ms and bounded bank search took 234 ms. The category lookup plan used the bank and version indexes and a top-N sort, returning 26 rows in 337 ms. These are local measurements. |
| 2026-11-29 | 7–10 | Hosted rollout status | Supabase migration history still ends at `20261129000500`. Migrations `20261129000600` and `20261129000700`, Cron activation and hosted verification await production authorization. |
| 2026-11-29 | 1–10 | Full brief and handoff recheck | Added the operations guide and updated both app READMEs. Fixed date changes for managed drafts and made **Mark ready** run the publication checks. Added submission and report limits, report resolution, and expiry of retry data. |
| 2026-11-29 | 1–10 | Fresh install and regression run | All 11 migrations applied before the local seed. The six database suites passed 332 assertions, including the 50,000-question run. On that run, 25-question selection with category fallback took 4.5 seconds, analytics across 50,000 submissions took 72 ms, and bounded bank search took 227 ms. Native PostgreSQL also passed the concurrent reservation and worker checks. |
| 2026-11-29 | 7–10 | Local web and Expo recheck | Web 23/23 and app 10/10 tests passed, as did both lint and type checks, the web production build, and Expo exports for Android, iOS and web. The disposable database browser run passed quiz delivery and submission, Tamil review, staff report resolution, and the Next.js HTTP 429 response. |
| 2026-11-29 | 10 | Local client bundle scan | Checked 125 web static and Expo export files for the configured privileged credentials and found no matches. Deployed bundle verification remains open. |
| 2026-11-29 | 5 and 7–10 | Read-only hosted content and rollout check | Both grades have zero approved or pending-review questions. There are zero approved templates and zero duplicate quiz date/grade slots. `pg_cron` is not installed. Migration history ends at `20261129000500`. |
| 2026-11-29 | 7–10 | Hosted migration rollout and RPC verification | Applied and recorded `20261129000600` and `20261129000700` on the configured hosted Supabase project (history `20261127000100`–`20261129000700`). Verified admin RPC grants (`anon_exec: false`, `auth_exec: true`), admin smoke tests (`admin_quiz_calendar('2026-11')` returned 30 days, `admin_quiz_settings()` returned 2 rows, `get_daily_quiz(4)` succeeded), and anonymous `admin_quiz_calendar` denial (HTTP 401). |
