# Mobile security and privacy review • 19 December 2026

Scope covers source, checked-in SQL, dependency metadata and synthetic accounts. No production credentials, user data, private endpoints or tokens are included. Deployed policies, legal compliance and installed storage security remain unverified. See the [risk register](RELEASE_CHECKLIST.md) for release gates.

## npm audit

The lockfile audit returned zero high or critical entries and three moderate package entries. There are **two distinct advisory IDs**. Both propagate through the same path.

| npm entry | Identifier and severity | Exposure and impact | Remediation and compatibility |
|---|---|---|---|
| minimatch 10.2.6 | [GHSA-g3hv-75wg-m249 / CVE-2026-118764](https://github.com/advisories/GHSA-g3hv-75wg-m249), moderate | Glob expansion may exhaust build resources with attacker-controlled patterns. No learner input path to this tooling was found. | Audit range ends before 11.0.1. Use a version covering both issues when the parent supports it. |
| minimatch 10.2.6 | [GHSA-c859-jr93-m5j4 / CVE-2026-140006](https://github.com/advisories/GHSA-c859-jr93-m5j4), moderate | Escaped literals can overmatch or undermatch paths. No direct app use of escape identified. Build risk depends on matching untrusted inputs. | Audit range extends through 11.0.7. Require a supported patched version above it or audited backport. |
| @expo/fingerprint 0.22.0 | Both above, moderate inherited | Path matching during fingerprint generation. An untrusted repository could influence inputs. | Declares ^10.2.6. Forcing 11 crosses its supported major. Prefer an Expo-approved fingerprint update and compare fingerprints and builds. |
| expo 58.1.4 | Both above, moderate inherited | Expo is a runtime dependency. This audit path reaches build tooling. No matching fingerprint or minimatch.escape strings in exported Hermes files, a limited corroborating check. | npm suggests 52.0.49, a six-major SDK downgrade with Router and RN compatibility risk. Declined. Recheck supported SDK patches before signing. |

Reproduce with npm ci in a clean checkout, npm ls minimatch @expo/fingerprint and npm audit --json. Run untrusted PR builds without signing credentials, restrict build resources and review lockfile and ignore-pattern changes. Track S1 until remediated or explicitly accepted by the security owner. The earlier critical cross-spawn entry is absent.

## Trust boundaries

- The main client checks HTTPS outside development and accepts publishable or legacy anon keys. Local configuration passed HTTPS and publishable-prefix checks without printing values. The tracked environment example contains configuration names. Remote EAS values were unavailable. Never embed admin credentials. No console logging calls were found under app/src. Audit native, SDK and monitoring logs separately.
- SMS verification precedes registration. The student session uses SecureStore on native and AsyncStorage in the preview. URL session detection is disabled. Foreground refresh and SIGNED_OUT handling exist. Protected routes guard the UI. Cached session data alone cannot authorize server operations.
- Daily quiz RPCs use a separate public client. Assume questions and anonymous submissions are public. Check published-only visibility, abuse controls and anonymous analytics integrity on staging. The submission migration locks a quiz and attempt key, hashes answers and returns the prior result on an identical retry. Keys identify retries and grant no privileges.
- Recording SQL enables RLS, permits verified learners or admins to read and limits inserts to admins. Grade is a client filter. Confirm whether all verified learners may view both grades. The deletion SQL checks auth.uid(), the expected user, active session and verified phone. Test these policies against a disposable deployment including other-user denial and grade isolation.
- AsyncStorage retains local profile names, phone numbers, grades, IDs, questions and results across logout. Storage is profile-prefixed except for the first profile, which inherits legacy device practice. Review data minimization, encrypted storage, OS backup exclusions and shared-device reassignment before launch. Deletion clears the current device and uses a persisted cleanup marker after RPC success. Verify interruption between RPC commit and marker persistence and deletion on other devices.
- The shared Tamil notice describes SMS, practice, deletion and video. Registration also writes student_name to auth metadata and grade to a shared table. The notice emphasizes local storage and mentions Android/web YouTube use, while the class player can run on iOS too. Verify the described 48-hour retry retention against deployed cleanup. Resolve P1 before distribution.
- The native player restricts navigation to the selected embed and local page, disables file access, mixed content and shared/third-party cookies and uses a privacy-enhanced embed. The iframe API and video hosts still receive requests. Quiz image validation permits HTTPS hosts generally. Inventory content origins and third parties, prevent sensitive URLs and approve child-safe content and external navigation.

## Phase 4 • local authorization evidence

All 18 migration files were applied in an isolated PGlite database using synthetic auth tables and role claims. The application uses client-side route guards plus database authorization. The web proxy requires a confirmed phone and selected grade for protected routes, including its quiz API. The mobile quiz provider uses public RPCs directly. Never rely on the web proxy to protect those RPCs.

| Surface | Expected boundary and verification | Status |
|---|---|---|
| Public get_daily_quiz, submit_daily_quiz, report_quiz_question | Anonymous access by SQL grant. Published daily set only. Check unavailable and flagged sets, rate limits, retry receipt and hash conflict. Public RPCs expose marking after submission. | Resolved and verified locally for analytics suite paths. Owner must confirm public model |
| Quiz results and question bank | No learner read of raw submission events or admin analytics. Score receipt keyed by quiz, attempt and answer hash, without an account binding. Local denial, retry and conflict tests passed. | Resolved and verified locally |
| scholarship_student_grades and student_profiles | Anonymous denial, A inserts own grade, cannot insert for other ID, A and B read only own row. No direct student_profiles read. Grade insert checks phone claim presence. | Resolved and verified locally |
| math_dashboard, math_result, math_save, math_submit | Private tables, enrollment and auth.uid based operations. Fixture B has a saved result, A sees null and anon is denied. Check save revisions, enrollment expiry and cross-account attempts on staging. | Partially resolved |
| scholarship_classes and class_recordings | Admin inserted a class and recording. Anonymous access denied, unverified recording read empty, learner class insert denied. Verified Grade 4 could read Grade 5 metadata. SQL intentionally uses verification without grade isolation. Video IDs do not enforce provider-side entitlement. | Requires business-owner approval |
| delete_my_student_account | SQL fixture covers inactive session, wrong ID, current session, repeat deletion and cascade. Auth session table simulated. | Resolved and verified locally |
| Admin membership, students, bank, imports, generation, quiz scheduling, alerts, analytics and math authoring | Membership checks and private schemas. Anonymous/learner admin overview denied, admin control passed. Six existing database suites cover authoring and operations. Review every deployed grant and privileged service configuration. | Partially resolved |
| Web /api/quiz/[grade] GET and POST including reports, dashboard/groups/[grade] | Proxy checks user, grade and requested path. Test signed-out, missing grade, wrong grade, correct grade and malformed input on staging. WhatsApp invite redirects leave the website. | Blocked for deployed tests |
| Admin question-bank export, question-import sample/schema and server actions | Download handlers use getAdminAccess. Exercise signed-out, student and authorized admin cookies independently on staging. Verify no sensitive error details in server logs, including quiz request error logging. | Blocked for deployed tests |
| send-sms edge hook | POST, Standard Webhooks signature and phone/OTP format checks. Test invalid signature, expiry and valid hook only against a stub SMS sink. Never capture payloads. | Blocked |
| Media storage and external images | No project-managed Supabase bucket policies or storage client calls found in reviewed migrations and app/web source. HTTPS images and external video URLs have independent access rules. Confirm actual bucket inventory, origin controls, sharing and revocation. | Blocked |
| Token validation | SQL role fixtures assume trusted claims. The browser rejected a mocked expired refresh. Real expired/invalid JWT rejection requires an Auth/PostgREST gateway. | Blocked |

### Reproduce without a production connection

From app, run the following in a scratch directory. The package lives outside the app dependency tree. PGlite needs no database credentials. The deletion fixture rolls back.

```bash
scratch=$(mktemp -d)
npm install --prefix "$scratch" --no-audit --ignore-scripts @electric-sql/pglite@0.6.3
cp tests/authorization.mjs ../web/supabase/tests/*.mjs "$scratch/"
for suite in "$scratch"/*.mjs; do
  node "$suite" "$PWD/../web/supabase" || break
done
```

The six existing suites passed 94, 68, 22, 42, 43 and 65 assertions respectively in filename order. The analytics fixture needed auth phone and metadata columns for later migrations. The new authorization suite also passed. For separate gateway tests provision an isolated Supabase CLI instance at 127.0.0.1:54321 with the same migrations. Inject QA_ANON_KEY, QA_LEARNER_TOKEN and QA_EXPIRED_TOKEN from local test secrets and run `node tests/local-gateway.mjs`. Use a genuinely expired local JWT and a current disposable learner. No service key. The script is read-only and syntax-checked, execution is pending.

## Phase 4 • privacy inventory and minimization

| Data and purpose | Locations and recipients | Retention and proposed reduction |
|---|---|---|
| Guardian mobile number, SMS code, account UUID, verification and session metadata | Supabase Auth, signed SMS hook, Text.lk for delivery. Native session in SecureStore, preview in browser storage. Phone also cached in profile. | Logout ends local session. Confirm provider logs, token lifetimes and backups. Remove redundant cached phone after legacy migration. Never log codes. |
| Learner name and grade | Local AsyncStorage, Supabase user metadata student_name, scholarship_student_grades and authorized admin views. Local grade change may differ from original shared grade. | Retained locally through logout. Server records tied to account. Prefer a short display name, no school or birthday. Encrypt or minimize local profile and review backup exclusion. |
| Answers, question index, scores, explanations, retry ID | Device per-profile attempt repository. Public grading RPC receives quiz, grade, chosen IDs and retry ID. Database stores score events, hash and temporary retry result. | No general local expiry found. Pruning function clears retry fields older than 48 hours when run. Score events remain. Confirm scheduler, backups and retention limits. Avoid identifiable free text. |
| Optional separate math enrollment, exercises and results | Shared math backend and local drafts. No current mobile lesson route. Web question reports can include free text. | Confirm separate enrollment deletion, report retention and access. Collect only necessary reporting detail. |
| Class names, dates, video IDs, playback position and network requests | Supabase recording catalog, YouTube embed/API and related CDNs, configured image hosts. Position in modal memory only. External hosts may receive IP, device/browser information and referrer. | Modal closes discard position. Confirm provider logging, cookies, international transfers and child eligibility. Approve hosts or disable external media before distribution. |
| Diagnostics and analytics | Server quiz counts and request buckets, potential Auth, hosting, store and OS diagnostics. No dedicated mobile advertising or crash SDK identified. | Verify vendor settings, data regions, retention and redaction. Avoid session replay, persistent child identifiers and raw exception payloads. |

### Unpublished drafts • requires business-owner approval and legal review

These are review copies only. Replace bracketed fields, reconcile existing Tamil text in shared/app-information.ts and obtain a fluent translation review before release. No legal page, consent flow or store declaration was published.

**Privacy Policy draft**

[Operator and contact] provides Axzell Education for scholarship practice. We use a parent or guardian's phone number for account verification. Supabase manages accounts and Text.lk delivers verification codes. We save the learner's name and grade on the device and with the account. Authorized staff can access account details for administration. Practice progress and results are stored on this device. Selected answers go to our grading service, which keeps retry information and learning statistics. [Insert confirmed retention schedule, legal bases, hosting locations, safeguards and rights contact.]

Opening a class recording on Android, iPhone, iPad or web can send network and device information to YouTube and its delivery providers. Question images can load from external hosts. Written explanations remain available when external explanation videos are hidden. Separate mathematics services may store enrollment and results across devices. Contact [approved channel] to request access, correction, deletion or other applicable rights. [Add applicable regulator, complaint process and transfer details.]

**Terms and Conditions draft**

A guardian should help set up and supervise a child's account. Use a number you are authorized to use. Keep verification codes private. Use the exercises for learning and respect the rights of content owners. Do not share private class links or other learners' information. A submitted quiz may become read-only while we confirm the result. Connectivity and daily availability can affect access. Practice scores are educational feedback and do not guarantee an examination result. Contact [support] for corrections or access issues. [Confirm operator, eligibility, licensing, fees if any, suspension and appeals, governing terms, consumer rights, revision process and effective date.]

**Parent or guardian notice draft**

Please enter your own phone number and help your child choose a display name and grade. The name and grade are saved to the account. Progress can remain on a shared device after sign-out. Supervise video use because external services may receive connection details. Children should ask an adult before opening a recording and should never share a login code. [Confirm available controls and alternative learning options.]

**Account and data deletion draft**

Open About → Delete Account, read the confirmation and confirm only if you want to remove the account. This requests deletion of the signed-in account and linked records and clears its local practice on this device. If access is lost, visit the [deletion page](https://axzelledu.com/delete-account) or use [approved support channel]. Clear app data separately on other devices. Ask support about separately issued mathematics access. [Specify retained statistics, backup expiry, exceptions and processing time after verification.]

**Consent review draft**

Phone verification establishes control of a number. It does not establish guardianship or informed permission. Determine lawful basis by purpose and country, age-appropriate assurance, whether guardian authorization is needed and how to document withdrawal. If consent is required for optional media, keep it off by default and offer separate, revocable choices without blocking written practice. Example subject to approval — “I allow this child to open external class videos. I understand the provider may receive device and network information. I can withdraw permission through [verified control].” No such control is currently represented as implemented.

Counsel should verify commencement, amendments, territorial scope, child safeguards, processor contracts, breach duties and transfers under Sri Lanka's [Data Protection Authority materials](https://www.dpa.gov.lk/) and [2025 amendment](https://dpa.gov.lk/acts/22-2025_E_251104_201549%20%281%29.pdf). If UK law applies, assess UK GDPR and the [ICO Children's Code](https://ico.org.uk/for-the-public/the-children-s-code-and-children-s-online-privacy/) including best interests, high privacy defaults and impact assessment. Review [Google Families](https://support.google.com/googleplay/android-developer/answer/9893335), [Play deletion](https://support.google.com/googleplay/android-developer/answer/13327111) and [Apple review rules](https://developer.apple.com/app-store/review/guidelines/) for age declarations, SDK eligibility, parental gates, external content and deletion. No legal conclusion is implied.
