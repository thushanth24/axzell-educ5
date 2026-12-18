# Functional QA • 19 December 2026

## Phase 4 regression results

Current release-mode fixture exports passed for Android, iOS and web. App tests 16/16 and web tests 23/23 passed. Both projects passed lint and TypeScript. Expo package compatibility and Doctor 20/20 passed. See [authorization evidence](SECURITY_REVIEW.md) for the isolated database suites. No live learner accounts were used.

### Media • M1 resolved and verified in Chromium

1. Cold-open a recording with external DNS disabled. The embed document failed with ERR_NAME_NOT_RESOLVED. After the 20-second deadline the [error and manual retry](.expo/p4-evidence/media-unavailable.png) appeared. Retrying recreated one frame. A simulated player error, offline signal and 42-second resume URL were checked.
2. Open a public YouTube API example in a clean browser using a synthetic catalog and user. Observe actual player state 1, switch Chromium offline, verify Try Again, reconnect, retry and observe playback state 1 again. The replacement frame requested start=4. Seeking is approximate. This validates a public sample, not entitlement or any private recording.
3. Player message parsing tests cover playing, buffering, invalid messages and errors including provider error codes. [YouTube player events](https://developers.google.com/youtube/iframe_api_reference) inform the state mapping. The web message transport depends on provider behavior. No automatic playback retry occurs. Only bounded handshake messages are sent. The player is removed on failure and event listeners and timers are cleaned up.
4. Videos use IDs, with no application-issued expiring media URL. A retry rebuilds the embed so the provider can obtain fresh media. Removed content or unsupported streams may remain unavailable. Provider-specific 5xx, codec failures and expired upstream streams were not separately induced. Confirm on devices. Position is kept in memory within one open modal only.

### Quiz • R2 partially resolved

A browser fixture at 320×568 returned 503 on submission. The [pending state](.expo/p4-evidence/pending.png) disabled all four options. Reopening Finish and choosing Try Again sent the same key, accepted the matching response and reached results. Tests additionally cover simultaneous calls, changed answers, persisted pending state, malformed result, 401/403, conflict, lost acknowledgement and failed final write. A restored repository simulates restart. Actual process termination remains pending.

The existing anonymous RPC does not require the learner token. A gateway rejection leaves the saved payload intact. Sign back in if necessary and retry from the same profile. No background auto-submit or overwrite is performed. The backend locks by quiz and key, rejects a different hash with 22023 and returns its original receipt on identical replay. Local SQL checked the unchanged result and one analytics event. Date and publication checks precede replay. After withdrawal or rollover an unresolved attempt may require support. Separate clients and deleted or corrupted storage lack a shared server identity. No global exactly-once guarantee is made.

## Historical Phase 3 results

All account operations used synthetic local data. The current browser run used a production-mode Expo export, Supabase mode with a fictitious HTTPS host, hidden external explanations, and Chromium fetch interception. No SMS, live RPC or real account modification occurred. A public fixture thumbnail loaded on the first media run. A clean Chromium profile with external DNS disabled then confirmed net::ERR_NAME_NOT_RESOLVED for the frame document. Playback was not verified. Phase 2 evidence predates this patch. Local .expo artifacts are ignored by Git.

| Workflow | Status | Scope and result |
|---|---|---|
| Guardian phone → SMS → student name and grade → Home | Passed | Current browser fixture at 390×844, reduced height, 1024×768 and 320×568. Completed profile creation, saw Start Quiz. No separate parent dashboard exists. |
| Logout and expired refresh | Passed | About → Sign Out returned to Send Code and removed the fixture session. Direct quiz entry with expired session and refresh rejection returned to sign-in without a question. |
| Account deletion | Passed | About confirmation sent expected fixture user ID. Mock success cleared local profile and first-profile quiz keys and returned to login. Previous cancel flow passed. |
| Session recovery | Passed | Earlier fresh same-origin browser page restored Grade 5 and answers. Repository restart covered both progress and results. Full document reload stalled in an earlier harness run, see R3. |
| Grade 4 and 5, Home, Practice, grade, quiz | Passed | Phase 2 grade-specific mock journeys, question grid, option changes, keyboard, index and answered counts. Unit coverage includes unpublished quiz, invalid content, date rollover and mode isolation. |
| Network loss, timeout, instability | Passed | Earlier offline answer save, delayed recording list, 503 → retry and empty state. Current grade request aborted at 12 s and Try Again loaded the quiz. Adapter tests cover status 0, 408, 429, 500, 503, 504 and reject 401/403. |
| Interrupted submission and storage | Passed | Lost response after simulated commit, failed completed-result write, restart and same-answer retry produced one simulated commit across three calls. Concurrent completion serialized. Corrupt storage and failed pre-send write tested. Changed-answer ambiguity remains R2. |
| Results, progress and learning content | Passed | Phase 2 mock submissions, totals, missed filter, Tamil explanations, image enlargement and local completed review. No evidence of cross-device score sync. |
| Class recordings | Passed | Browser list, navigation, modal resize and close. Unit tests validate video IDs, exact embed selection and autoplay configuration. |
| Unavailable video | Failed | Current web preview remained in the player with no Try Again after 24 s of blocked embed access. See M1. |
| About, support, privacy, fallback | Passed | Phase 2 browser routes and current account flows. Public URL checks in release checklist. |
| Daily Mathematics | Not tested | No reachable mobile route. Removed its claim from local Apple listing metadata. Standalone math client and deletion cleanup exist. |
| Live OTP, invalid code, resend, cross-user access, token renewal and deletion | Blocked | Requires disposable staging accounts and deployed policies. See A1. |
| Process kill, background/foreground, native keyboard, real media interruption | Blocked | No installed device. See D1–D3 and M2. |
| Student comprehension and parental consent | Requires manual verification | Tamil-speaking guardian and student review with appropriate consent. See P1. |

## Repeatable checks

Run npm test from app for 13 Node tests. Current browser checks used a local SPA fallback server, an isolated browser profile and synthetic responses for OTP, verification, user update, grade reads/writes, logout and deletion. For expiry set a past session expiry and respond to refresh with HTTP 400 invalid_grant. For timeout leave get_daily_quiz pending until its abort signal, then return a valid same-day published fixture on retry. For media block YouTube and the privacy-enhanced embed host before opening a fixture recording. See [timeout](.expo/release-evidence/timeout.png), [media](.expo/release-evidence/media-inspect.png) and [prior captures](.expo/phase2-review/sdk-interactions/). Run [N01–N16](NATIVE_TESTING_CHECKLIST.md) separately.
