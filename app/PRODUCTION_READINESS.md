# Axzell mobile production readiness

Assessment date: 19 December 2026 (Asia/Colombo). Scope: the Expo mobile application and its release-mode React Native Web preview.

## Phase 4 decision • commercial release HOLD

Internal QA can continue. The browser media failure and changed-answer retry defect have been corrected locally. No installed native candidate, deployed authorization evidence or approved privacy disclosures are available.

| Blocker | Original cause and correction | Evidence and limitations | Status |
|---|---|---|---|
| M1 web recovery | Iframe load fired on failed navigation. Validate player messages against exact origin and source. Bound the handshake, time out startup and buffering, unmount on failure and retry manually. | DNS failure showed retry. Public sample reached playing, disconnected and played again after retry at 4 s. | Resolved and verified |
| M2 native recovery | Buffering lacked a deadline and retries lost position. Native WebView now reports player state and time to the shared recovery flow. | Hermes exports passed. Real WebView interruption, orientation, platform errors and backgrounding still need N09. | Resolved but native verification pending |
| R2 submission | Edits could rotate the idempotency key after a lost acknowledgement. Freeze confirmed payload locally, share pending calls and reconcile via same-key replay. | Browser 503 recovery, repository restart and SQL conflict tests passed. Only within the saved local attempt and server availability window. | Partially resolved |
| A1 authorization | Local checks previously used mocked services. Added isolated database role tests and a localhost gateway test. | Seven SQL suites passed against synthetic Auth. Real JWT, OTP, deployed grants and service configuration remain unverified. | Partially resolved |
| P1 disclosure and terms | Existing notice omits server fields and iOS media recipients. Prepared unpublished replacement drafts and a data inventory. | No production notice changed. Operator, lawful basis, consent, data flows, jurisdiction and retention need review. | Requires legal review |
| P2 data minimization and recording scope | Local data survives logout and verified accounts can query both grades. Documented controls and demonstrated scope in SQL. | Confirm retention, legacy ownership and entitlement policy before changing access. | Requires business-owner approval |
| D1–D3, R3 and C1–C2 | No installed app, device lab or remote release evidence. Expanded SDK and device runbook. | Physical accessibility, performance, native restart, reload investigation, signing and crash telemetry remain open. | Blocked |
| C3 and S1 | Store declarations and inherited build-tool advisories need owner disposition. | No forced upgrade or external submission. | Requires business-owner approval |

The [release register](RELEASE_CHECKLIST.md) tracks severity and next actions. See [functional verification](FUNCTIONAL_QA_REPORT.md), [privacy drafts and authorization tests](SECURITY_REVIEW.md), [device runbook](NATIVE_TESTING_CHECKLIST.md), [device matrix](DEVICE_COMPATIBILITY_MATRIX.md) and [performance](PERFORMANCE_REPORT.md). Earlier phase measurements below are historical.

## Historical Phase 2 assessment

**Suitable for continued internal QA. Commercial release approval is pending native and live-service validation.** The Phase 2 design and functionality were evaluated using the actual rendered browser application. The installed native experience and performance on affordable student devices remain unverified.

| Area | Evidence-based assessment | Evidence and remaining work |
| --- | --- | --- |
| Visual design quality | Improved and cohesive | 384 before and 384 after viewport captures were inspected. Short landscape actions, question readability, result review priority and parent navigation have visibly improved. Native visual sign-off remains pending. |
| Brand consistency | Strong across inspected routes | One evergreen, parchment and gold palette, bundled Tamil type and consistent Ionicons. Media and help surfaces have a different visual priority from daily learning. |
| Responsive design | Verified in release web preview | 32 live logical viewport dimensions and 12 routes, including portrait, landscape and split-width simulations. Native window, inset and hinge behavior remains pending. |
| Educational usability | Improved in fixture walkthroughs | Real answered counts, identifiable selected options, local answer saving, actionable missed-question review and preserved explanation content. Observation with Tamil-speaking students and parents is still needed. |
| Accessibility | Improved; partial evidence | Browser keyboard selection, visible focus, contrast sampling and enlarged text simulations. Native font settings, VoiceOver, TalkBack and device focus order are pending. |
| Navigation | Verified in browser fixtures | Primary destinations, Home recording shortcut, pushed quiz, grid navigation, filter, confirmation and resize state checks succeeded. Native Back and gestures require device tests. |
| Performance | Source review and synthetic browser measurements | No decorative dependencies, compressed bundled assets, existing code-splitting, reused data and virtualized review. Native launch, memory, frames and constrained-device profiling are pending. |
| Production readiness | Pending release gates | Package compatibility and automated checks are part of the evidence; installed signed builds and approved live services require final verification. |

## Technical checks

Phase 2 used Expo SDK 58 and the existing test suite. The SDK installer aligned the six packages recommended by `expo install --check`: Expo 58.1.4, Expo Router 58.1.1, React Native 0.88.2, React Native Screens 4.31.0, Expo Secure Store 58.0.4 and Expo Status Bar 58.0.6. The installer added Expo Status Bar's configuration plugin. The lockfile records those versions.

- `npm run lint` and `npm run typecheck` passed during the phase.
- `npm test` passed all ten existing tests, including the two Grade 4/5 mock quizzes, validation, Colombo date rollover, the Supabase adapter, saved progress, submission retry serialization and player configuration.
- The Expo compatibility check and Expo Doctor passed after SDK alignment (20 of 20 checks).
- Expo exported Android, iOS and release web bundles with the fixture configuration. These are compilation artifacts and browser test material. The native APK/IPA, signing and installation checks are pending.

### Dependency advisory review

The initial npm audit following SDK alignment reported four dependency advisories, including a critical advisory related to `cross-spawn` on Windows. The targeted compatible update resolved that critical entry by moving the transitive package to 7.1.2, and moved the ESLint-side `minimatch` to 11.0.18. The resulting audit shows zero critical and zero high findings, with three moderate entries. Those entries track the remaining `minimatch@10.2.6` exposure through Expo's fingerprint tooling and Expo itself. The registry's suggested forced fix would downgrade Expo to a different SDK major. Record and review the upstream supported fix before signing a release. Keep the lockfile and rerun the audit as part of release QA.

- [cross-spawn affected and patched versions](https://github.com/advisories/GHSA-w3gc-668g-rf8f)
- [minimatch escaping advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4)
- [minimatch amplification advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)

The reviewed dependency paths are development/build toolkit modules. The audit does not assess Supabase configuration, device credentials or runtime exploitation of the installed mobile app.

## Performance and constrained connectivity

### Implemented and reviewed

| Concern | Observed architecture or change |
| --- | --- |
| Startup | Existing startup waits for bundled fonts and session restore before showing the navigator. The launch fade is bounded to 180 ms and honors Reduce Motion. There is no fixed decorative waiting period. Expo web production uses route code splitting. |
| Screen transitions | Quiz and authentication transitions use the native animation driver on Android/iOS and respect reduced motion. Answer selection, selection focus and local save feedback remain lightweight. |
| React rendering | The existing React Compiler stays enabled. The review data is memoized by its saved attempt and filter, so opening the video modal and changing the window avoid rebuilding the question collection. The individual review cards are memoized. |
| Daily data | Existing per-profile daily quiz caching is retained. Overlapping loads during the same focused day now share one pending request; date rollover, error handling and the existing serialized local repository are preserved. |
| Large lists | Review uses FlatList with its existing bounded render window, 3 initial items and batch size 4. Question numbers use the existing measured grid, with a maximum of 50 questions in the validated data model. A typical class recording collection is rendered as grouped rows. Measure unusually large class lists on the target Android device before considering further virtualization. |
| Assets | Reuse the existing WebP brand mark (~60 KB) and study image (~196 KB), and three bundled Tamil fonts (~79 KB each). No new illustrations, videos, decorative animation libraries or additional font packages were introduced. |
| Memory | The existing player mounts when selected and closes with the existing lifecycle behavior. Review and quiz session state remain locally bounded. Actual native memory pressure, WebView lifecycle and frame timing require device instrumentation. |
| Network | Existing Supabase client request timeout, local attempt cache, serialized save and submit retry remain. Browser fixtures exercised a delayed recording request, error, manual retry and empty list. An answer was selected and saved while the browser network was offline. |
| Offline | Automated storage tests cover persisted progress, corrupt records and retry. The loaded browser quiz saved an answer offline. Real installed process restart, weak SMS/OTP connectivity, live RPC and media availability remain device and backend tests. |

### Measured browser startup (synthetic)

A local release-mode web export was served by an uncompressed loopback HTTP server. Chromium loaded a cached-profile fixture in a 390 × 844 logical viewport with resource caching disabled. A run was considered interactive when the Start Quiz action appeared and the launch overlay was absent, sampled at 100 ms intervals. There were three runs per condition.

| Condition | Interactive time samples | Median |
| --- | --- | --- |
| Local CPU and network | 0.653 s, 0.640 s, 0.655 s | 0.653 s |
| 4× CPU slowdown, 150 ms latency, 200 KB/s download and upload | 13.197 s, 13.231 s, 13.158 s | 13.197 s |

The test transferred about 2.4 MB of uncompressed resources per cold web navigation. Sampled browser JS heap values were 20–31 MB across the final runs. Garbage collection and multiple navigations affect those readings, so the values do not establish a memory-leak conclusion. The result shows that the web preview can take a noticeable time on a throttled connection. Bundled native assets have different startup and network characteristics. This is a synthetic browser estimate, distinct from native app startup, RAM and frame metrics.

Final SDK-aligned raw timestamps are in [performance.json](.expo/phase2-review/sdk-interactions/performance.json). The earlier Phase 2 export measured local median 0.671 s and throttled median 13.121 s ([earlier measurements](.expo/phase2-review/interactions/performance.json)). These runs do not demonstrate a material startup improvement; they document the cost and provide a reproducible comparison reference. The final exports produced approximately 3.6 MB Android and iOS Hermes bundles and a 1.1 MB web entry script with separately exported route chunks.

## Native validation and release gates

The [native testing checklist](NATIVE_TESTING_CHECKLIST.md) documents the unavailable SDKs and devices, exact commands and test steps.

Before promoting a build for commercial release, obtain the following evidence.

1. Run the signed or organization-controlled native preview on Android phones, Android tablets and at least an iPhone and iPad. Verify the environment-specific tests, safe areas, gestures, hardware back, accessibility text, screen readers and window transitions. Include an affordable physical Android device and measure launch, frame timing and memory.
2. Test OTP delivery, session persistence, actual public Supabase RPCs and published quiz content with an approved disposable learner. Exercise interrupted submission and retry, both grades, account deletion and isolation of stored attempts. No live account deletion or external service writes were performed as part of the browser audit.
3. Verify intended media availability in the production profile, approved video playback, external media privacy disclosure, target audience/age rating, and store listing details with the account owner. The existing profile hides external answer-explanation videos and leaves class-recording playback subject to its existing product behavior.
4. Re-run Expo compatibility, Doctor, audit, TypeScript, ESLint and tests, and review the upstream tooling advisory status when preparing the actual release build.
5. Attach native screenshots, device model/OS, test results and performance measurements. The commercial release decision should reflect that evidence and the approved app review/testing process.



## Final SDK-aligned verification

The final dependency-aligned build was exported again and the complete 32-viewport × 12-route browser matrix was rendered. [Final machine-readable matrix](.expo/phase2-review/sdk-final/matrix.json). All 384 screenshots were captured, with zero unintended horizontal overflows. The 384 visually inspected pre-upgrade captures were compared pixel by pixel with the upgraded captures. There were 375 exact matches; the other nine had mean absolute RGB differences below 0.001 on the 0–255 scale and were visually inspected. [Image comparison data](.expo/phase2-review/sdk-regression.json) and [nine differences](.expo/phase2-review/sdk-regression-differences.jpg).

| Check | Final result |
| --- | --- |
| ESLint, TypeScript | Pass |
| Existing automated tests | 10/10 pass |
| Expo dependency compatibility | Pass |
| Expo Doctor | 20/20 pass |
| npm audit | 0 critical, 0 high, 3 moderate tooling-chain entries pending upstream compatible fix |
| Android, iOS and web production-mode export | Pass — fixture configuration |
| Browser rendering | 384/384 captures; no unintended horizontal overflow |
| Text enlargement | 200% simulated browser text across all 12 route states; labels and long text wrap, with scrolling where necessary |
| Grade 4 and Grade 5 quiz | Answer selection, save, navigation, submission and review passed against fixture quizzes |
| Local persistence | A selected Grade 5 answer and locally stored session restored in a fresh page without reseeding test storage |
| Compact review filters | Missed-question action opened the selected filter within the visible strip; filter persisted on resize |
| Parent verification and profile | Phone, OTP and profile entry with intercepted auth; resized inputs retained their contents; reduced-height form remained actionable |
| Network recovery | Delayed/rejected recording load, explicit retry, empty state and offline cached-quiz answer save passed |
| Media and density | Image enlargement captured at simulated DPR 3 and DPR 2; recording player UI opened, resized and dismissed with external media requests blocked |
| Keyboard | Enter selected a quiz answer with visible focus |
| Native runtime and live services | Pending |

Measured palette contrast ratios include strong text on page 14.26:1, muted on page 5.90:1, white on primary 7.51:1, muted on input 6.00:1, green on mint 6.56:1, red on rose 6.60:1, control line on paper 3.61:1 and focus on paper 4.13:1. Sampled pairs meet their applicable WCAG text or non-text contrast threshold. Text-enlargement evidence is linked from [UI_UX_AUDIT.md](UI_UX_AUDIT.md). This partial accessibility evidence does not establish full WCAG conformance.

A direct automation attempt to reload an in-progress browser quiz stalled during full document navigation. Opening a fresh page in the same browser profile, with the fixture seeding disabled, verified the stored session and selected answer and allowed successful completion. Native process-restart and back-navigation behavior remain explicit device-test cases.
