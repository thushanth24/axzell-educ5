# axzell education

A Tamil-medium Grade 4 and Grade 5 scholarship practice website for Sri Lankan students. The Next.js App Router application lives in `web` and uses Tamil UI copy, the `ta-LK` document language, and self-hosted Noto Sans Tamil fonts. Daily Mathematics uses a student sign-in for official submissions and synced history. Supabase is the production data backend.

## Local setup

Use Node.js 24 LTS with npm. From the repository root, run

```sh
cd web
npm ci
npm run dev
```

Open `http://localhost:3000`. Without Supabase settings, development starts in clearly labelled demo mode. Each grade has 20 original Tamil multiple-choice questions with four options and one marked answer each. The same demonstration question sets are reused daily with distinct date-specific quiz IDs. They require teacher approval before release. See [the Sri Lankan government country profile](https://www.gov.lk/sri-lanka/country-overview), [the embassy country profile](https://www.emb-havana.gov.lk/en/sri-lanka-profile), and [the Parliament building history](https://www.parliament.lk/en/home/business-of-the-house/view/2548) for the local general-knowledge references used in the demo set.

Copy `.env.example` to `.env.local` to configure the site. The default wordmark is axzell education. The supplied logo is the default for the header, footer, About page, and browser tab. The supporting brand artwork informs the green, teal, and gold palette. Use Tamil for student-facing copy and put approved logo overrides and teacher image files in `public/images`. The teacher section appears once both a name and bio are supplied. Build again after editing branding for production.

| Configuration | Behaviour |
| --- | --- |
| No mode or credentials in development | Mock provider. |
| `QUIZ_DATA_MODE=mock` | Explicit demo mode, including for local production-build testing. |
| `QUIZ_DATA_MODE=supabase` with both settings | Supabase provider. Configuring both public settings without a mode also selects Supabase. |
| Production without a provider or with a broken connection | Tamil error state with a retry action. No demo fallback. |

## Routes and student flow

| Route | Purpose |
| --- | --- |
| `/` | Homepage with grade selection, subject library, family guidance, and practice steps. |
| `/practice` | Grade 4 and Grade 5 practice hub. |
| `/resources` | Tamil subject library for mathematics, Tamil, environment, and reasoning. |
| `/resources/[topic]` | Worked examples and self-check questions for both grades. |
| `/guide` | Family study routine and frequently asked questions. |
| `/grade-4`, `/grade-5` | Daily status, Colombo date, encouragement, and locally saved results. |
| `/quiz/4`, `/quiz/5` | One question at a time, progress, answer changes, question navigation, and confirmation with an unanswered count. |
| `/quiz/[grade]/results` | Score, percentage, status counts, and encouragement. |
| `/quiz/[grade]/review` | Filters, all four options, chosen and correct answers, explanations, and optional video. |
| `/about` | Platform introduction and optional teacher information. |
| `/admin/login`, `/admin` | Supabase administrator sign-in and management workspace. |

Attempt routes send `noindex, nofollow` metadata. Local results can be opened by immutable attempt ID or by opening the results route directly, which shows the most recent completed attempt for that grade. Availability and submission follow the `Asia/Colombo` date. A new calendar day has a new quiz when published. Completed results remain available locally after the day ends. An unfinished quiz cannot be submitted after its day ends. There is no quiz countdown.

## Implementation layout

```text
web/
  public/                      Self-hosted Tamil fonts and homepage illustration
  src/
    app/                       Routes, metadata, CSS, and same-origin quiz handlers
    components/                Shared layout, cards, teacher information, and states
    constants/                 Tamil copy, grade routes, and academy configuration
    features/home/             Homepage sections
    features/quiz/             Dashboards, navigation, attempt screens, and review
    features/resources/       Tamil lessons, worked examples, and self-check exercises
    styles/                    Design tokens, site layout, homepage, and learning screens
    lib/quiz/                  Quiz model, date, providers, storage, and video adapter
    lib/supabase/              Supabase client setup
    types/                     Shared quiz, attempt, and provider contracts
  supabase/migrations/         Local PostgreSQL schema and RPC
  tests/                       Validation, scoring, date, and browser-storage unit tests
```

The browser calls the same-origin Next.js quiz handlers. Those handlers use either the isolated demo provider or Supabase. No additional backend service is needed. The provider and attempt-store contracts form the integration points for a future mobile client and authenticated synchronization. Use the Tamil constants and quiz contracts as the starting point for the mobile app.

The resource library includes eight short lessons and sixteen self-check questions. Students can retry these exercises immediately. Daily quiz scoring and saved attempts continue to use the existing quiz provider and repository.

## Supabase setup and content publication

### Daily Mathematics

Web students open **தினசரிக் கணிதப் பயிற்சி** from the practice page. In the Expo app, they use the **கணிதம்** tab. The same school-issued Supabase email/password account works on either platform. Keep the same Supabase project URL and publishable key in both app configurations.

1. Apply the migrations in order through [the shared student profiles migration](supabase/migrations/20261128000200_shared_student_profiles.sql).
2. From `web`, run `node supabase/import-mathematics.mjs <grade-4.json> <grade-5.json> <private-output.sql>`. Execute the generated SQL through a privileged database connection. It imports all ten sets as drafts and can be rerun against the same content. Keep the source files and generated SQL outside source control, public assets, and client bundles.
3. In Supabase Auth, provision each confirmed student account. Enroll the student through the admin portal or insert the Auth UUID and assigned grade into `public.student_profiles (user_id, grade)` as a privileged user. Students sign in with the issued credentials. They can view only the official exercise assigned to their grade and their own history.
4. Once a grade’s five sets have been reviewed, schedule them in one transaction. Update `math_private.sets.exercise_date` for the grade to the chosen Day 1 date plus `(day_number - 1)`. For example, the value expression `date '2026-12-01' + (day_number - 1)` schedules five consecutive Colombo dates. Run it only for the intended grade and its unscheduled sets. A scheduled set is immutable.

The mathematics API uses authenticated RPCs for the dashboard, incremental answer saves, official submission, and result review. Submitted attempts use a database key on student and Colombo date. The server awards four marks per correct answer and returns saved review data after submission. Keep the existing scholarship quiz workflow below for the separate 20-question quizzes.

The migration is [20261127000100_daily_quizzes.sql](supabase/migrations/20261127000100_daily_quizzes.sql). It includes the six normalized tables, reference and uniqueness constraints, indexes, default-deny RLS, and two public scoring/read RPCs with explicit grants and fixed search paths.

[The optional seed](supabase/seed.sql) loads the 40 Tamil demonstration questions, their options and solutions, and two draft quizzes dated for the Colombo calendar day when the seed first runs. Use it for local development or teacher review. Review the questions and set the intended quiz date before approving publication.

1. With the Supabase CLI initialized locally, apply the migration to a disposable local project using `supabase db reset`. Review and explicitly approve any deployment to a hosted project separately.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the project URL and the public publishable key (or legacy anonymous key). Use `QUIZ_DATA_MODE=supabase`. Keep privileged credentials in your separate authoring workflow.
3. Using privileged SQL, create a draft `daily_quizzes` row with the intended `grade_id`, Colombo calendar `quiz_date`, and a null `published_at`. Insert the 20 approved Tamil questions, four ordered options per question, one solution with a written explanation per question, and links in positions 1 through 20. Use stable HTTPS question image URLs and Tamil alternative text when supplying images. Supply only real, embeddable Tamil YouTube video IDs.
4. After reviewing the complete draft and verifying its intended date, set `published_at` to the release timestamp. The database validates completeness and then freezes the quiz and its linked content. A future timestamp schedules availability within the configured Colombo date. Use draft versions and new question IDs for edits before publication. The schema permits one published quiz per grade and date.

`get_daily_quiz` returns question text, optional image metadata, and options for the currently available quiz. `submit_daily_quiz` validates quiz availability, grade, question IDs, and option membership. It returns server-calculated results and all written or video explanations. Anonymous users have zero direct read or write access to content tables. Keep published content and image assets stable, and validate translations and publication times in the editorial workflow.

## Admin portal

Open **Admin sign in** in the website footer or visit `/admin/login`. The workspace includes enrollment and Daily Mathematics activity by grade, a searchable student directory with attempt history, scholarship quiz drafts and publication, and Daily Mathematics question editing and scheduling.

### Enable the portal in Supabase

1. Apply the quiz and mathematics migrations first, then apply [the admin portal migration](supabase/migrations/20261128000100_admin_portal.sql) and [the shared student profiles migration](supabase/migrations/20261128000200_shared_student_profiles.sql) to the same Supabase project. Use the same project URL and publishable key already configured for the web app.
2. In Supabase Auth, create and confirm a dedicated email/password account for the administrator. Copy its user UUID and run the following in the SQL Editor with privileged access.

   ```sql
   insert into admin_private.members (user_id)
   values ('<administrator-auth-user-uuid>')
   on conflict do nothing;
   ```

   Delete that membership row to revoke access. Every admin data operation checks current membership.
3. To create new student Auth accounts from the portal, set `SUPABASE_SECRET_KEY` in the web server environment. Use a Supabase secret key, or the legacy service-role key for the same project. Keep it server-side. Without it, administrators can still link existing confirmed accounts and manage enrollment and content.
4. Restart or deploy the web app with those settings. Sign in at `/admin/login` with the confirmed administrator account. To serve published scholarship quizzes from this database, use `QUIZ_DATA_MODE=supabase`.

Create a student with a school-issued email and initial password, or link their confirmed Supabase account. A student's name and grade are stored with their enrollment. These credentials work for Daily Mathematics on web and mobile. If an Auth account is created during enrollment but the profile save fails, check the student directory and use **Link an existing account** to complete enrollment. Existing enrollments can be renamed or reassigned without removing history.

The shared `public.student_profiles` table stores one row per enrolled student. Its `user_id` is the Supabase Auth user ID, so new subjects can reference `public.student_profiles(user_id)` from their enrollment and attempt tables. Supabase Auth stores the login, and `admin_private.members` grants administrator access. Profile data is available through authorized RPCs.

Quiz drafts can be saved with fewer than 20 complete questions. Publication requires 20 and locks the draft. The quiz becomes available on its chosen Colombo date. A mathematics set requires 25 questions before scheduling, and scheduled sets are read-only. Scholarship quiz scores and the mobile app's device-local profiles are stored on the device. The admin portal reports the Daily Mathematics records stored in Supabase. The website's resource lessons and branding are maintained in source files.

## Tests and build

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

The implementation passed TypeScript, ESLint, eight automated tests, and the production build. Chromium checks covered both grades, refresh and cross-tab behaviour, scoring, review filters, Tamil rendering from 320 px to desktop, invalid routes, unavailable quizzes, and optional media. Video player integration was exercised with intercepted requests. The migration was applied to a disposable local PostgreSQL engine to check anonymous permissions, draft and publication rules, immutable content, payload separation, validation, and scoring.

To exercise a local production build without Supabase, supply `QUIZ_DATA_MODE=mock` in `.env.local` before starting it. For a live rollout, use the production provider, apply the migration to the approved environment, publish approved quizzes, and deploy the Next.js app to a host that runs route handlers. Scholarship quizzes do not require a student sign-in.

## Operational limitations

- The restriction is one completed attempt per grade and immutable quiz ID in the same browser storage. Results cannot reliably follow an individual across devices, profiles, or browsers. Clearing browser data or using a private session resets local history. If storage is blocked or full, the site displays a Tamil error.
- Web Locks serialize competing submissions across tabs where supported. Older browsers use a storage recheck before saving the first completed result. Anonymous RPCs cannot enforce a per-student submission limit. A caller can submit directly, including with zero answers, and receive that day's explanations. The published quiz is practice material and scores are stored locally.
- YouTube videos load only on request, in a privacy-enhanced, non-autoplay embed. A Tamil error and an external link are provided for failed embeds. The player requests a Tamil interface, while YouTube controls its own branding, translated text and availability. Unlisted video links can be shared and are not protected paid content. [YouTube player parameters](https://developers.google.com/youtube/player_parameters)
- Teacher details and video references remain blank until real material is supplied. Demo content is separate from the database and requires teacher approval before release.
- Scholarship quiz history and legacy mobile profiles are stored locally. Daily Mathematics uses authenticated, cross-device records.

## Illustration

[Axzell study-room photograph](public/images/axzell-study-room.webp) is generated editorial artwork for the homepage. It was created with the built-in image generation tool and optimized as WebP. The generation prompt was

> Photorealistic documentary editorial photograph for a premium Sri Lankan Tamil education website, portrait 4:5 or nearly square composition. Two local Sri Lankan Tamil primary-school students around ten years old studying together at a broad timber desk in a bright architecturally simple school library in Sri Lanka. Main subject is a girl at center-left with warm brown skin, black hair neatly in two braids with dark ribbons, unbranded crisp light ivory school blouse. She is leaning gently over an open notebook writing with a pencil, absorbed and smiling slightly, looking at her work. A schoolboy to the right in a plain warm white shirt is consulting his own open book, secondary character, similarly focused. Show the whole heads and hands, photographed at seated eye level from a few metres back, desk with realistic exercise books visible at bottom. Large timber shutters and leafy green garden through a brightly backlit window in the softly focused background, natural afternoon sunshine, subtle fine grain and warm olive-gold tones, physically realistic faces, editorial magazine detail. Strong diagonal sunlight across the desk, enough breathing room around the faces for a flexible tall crop, quiet candid photograph, no posing or exaggerated smiles. No logos, no uniforms with insignia, no clearly legible text, no text overlay, no watermark. Do not create a graphic, frame, website, or illustration.

[Axzell homepage illustration](public/images/axzell-learning.webp) was created with the built-in image generation tool and optimized as WebP. The generation prompt was

> Use case: illustration-story. A premium contemporary educational website hero illustration, landscape 3:2, for a Sri Lankan Tamil primary learning organization. A cheerful Tamil Sri Lankan girl aged 10 in an emerald green top is writing in a workbook with a yellow pencil, a cheerful Tamil Sri Lankan boy aged 10 in a purple sweatshirt is beside her looking at her workbook, warm brown skin, dark hair. A lit desk lamp, books in purple and orange, a tiny globe, a simple desk across the bottom. Distinctive modern illustrated editorial magazine style, beautifully crafted flat gouache, crisp shapes, subtle paper grain, sophisticated and lively limited palette of deep purple, lilac, mint green, warm orange and light butter yellow. Light lavender background with clean purple abstract arch, a couple simple hand-drawn starbursts and school shapes. Exactly two children with natural faces and hands. Compelling simple centered silhouettes and books well inside the crop, generous clear margins. Illustrate just the artwork and lavender background. No lettering, no symbols that look like text, no numbers, no logos, no UI, no watermark.

[Homepage artwork](public/images/study-together.webp) was created with the built-in image generation tool and resized to WebP. The generation prompt was

> Use case illustration-story. A polished editorial children's book illustration for the right half of a Sri Lankan Tamil primary scholarship study website. Two Sri Lankan Tamil children aged 9 and 10 with dark hair and warm brown skin, a girl with pigtails in a lavender top and a boy in a teal top writing in an open notebook at a honey-yellow study table. Friendly expressive faces, crisp hand-drawn silhouettes, subtle grain, premium contemporary 2D schoolbook storybook style. A mint plant, small stack of colourful books, and tiny yellow and lavender stars. Lavender abstract arch behind the children. Whole scene centred with clear edges and breathing room. Solid pale lavender background #eee9ff suitable for blending into a website panel, wide landscape 3:2. No words, no letters, no numbers, no watermark.
