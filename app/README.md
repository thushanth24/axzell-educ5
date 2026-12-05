# axzell education mobile

A native Tamil scholarship practice app for Sri Lankan Grade 4 and Grade 5 students. It uses the website's visual identity, sample questions, and shared Supabase quiz operations.

## Start developing

The mobile app signs in with a Sri Lankan mobile number and a six-digit SMS code. Supabase Auth creates and verifies the code, and the project's Send SMS Auth Hook delivers it through Text.lk. After verification, the app reuses any local profile for that number, including its grade and saved practice attempts. It asks for a name and grade on devices without a matching profile. Use the sign-out button in About to switch numbers.

**Daily Mathematics** is available under **கணிதம்**. It uses the same Supabase account, grade assignment, Colombo schedule, and submitted history as the website. Configure the public Supabase URL and key even when the separate scholarship quiz is running in mock mode. See the [backend setup and publication steps](../web/README.md#daily-mathematics).

Use Node.js 24 LTS and npm. From the repository root, run

```sh
cd app
npm ci
npx expo start
```

- **Android** — open the QR code in Expo Go on a device using a compatible Expo SDK, or start an Android Studio emulator and press `a`. You can also run `npm run android` with an emulator available.
- **iOS** — open the development QR code with a compatible Expo Go installation on an iPhone, or use the iOS Simulator on macOS with Xcode and press `i`. You can also run `npm run ios` on macOS.
- **Browser preview** — press `w` or run `npm run web`. Browser preview exercises shared React Native UI and browser-backed AsyncStorage. The Android and iOS app binaries are built separately.
- **Native branding and release builds** — verify the configured launcher icon, native splash screen, OS gesture behavior, and fullscreen YouTube in a development or preview build. For a development build, install Expo Dev Client with `npx expo install expo-dev-client`, then use `npx expo run:android` or `npx expo run:ios` with the respective native toolchain, or configure an Expo Build development profile via `npx eas-cli@latest build:configure`. The package and bundle ID `lk.arivuchittu.scholarship` are provisional. Confirm them before signing for distribution. [Expo Router setup](https://docs.expo.dev/router/introduction/) · [Development builds](https://docs.expo.dev/develop/development-builds/introduction/) · [Expo Services](https://docs.expo.dev/eas/)

The current implementation uses native modules bundled with SDK 58 Expo Go. A signed store build, simulator or physical device is required to validate the app's packaging, installed behavior, and media integration.

## Demo and production configuration

Copy `.env.example` to `.env.local` and restart Metro after editing it.

| Setting | Use |
| --- | --- |
| `EXPO_PUBLIC_QUIZ_DATA_MODE` | Leave blank for development without credentials, set `mock` explicitly for a demo build, or set `supabase` for production. |
| `EXPO_PUBLIC_SUPABASE_URL` | URL of the **same** project configured in the website. |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The same public publishable key. A legacy anonymous JWT is accepted on runtimes with Base64 decoding support. |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | Optional override for the public support inbox. The app and website default to `axzelledu@gmail.com`. Match `ACADEMY_SUPPORT_EMAIL` on the website if overriding. |

Phone sign-in requires the Supabase URL and publishable key in every build. Set the quiz data mode to `mock` to use demo questions after signing in. Each grade has the same 25 Tamil demo questions, choice order, and explanations as the web fixture. Keep `src/services/mock-content.ts` in sync with the web fixture when reviewed demo content changes. Mock scoring runs locally, and the choices payload contains only questions and options. Production quiz data defaults to Supabase. Expo public variables are embedded in shipped builds. Supply only a publishable or anonymous key. [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)

### Text.lk phone OTP setup

1. From `web`, deploy the Supabase Edge Function with `npx supabase functions deploy send-sms --remote=<project-ref> --use-api --no-verify-jwt`. The function verifies Supabase's signed webhook requests before contacting Text.lk.
2. In Supabase Authentication > Hooks, configure **Send SMS** as an HTTP hook pointing to `https://<project-ref>.supabase.co/functions/v1/send-sms`. Use the hook's signing secret as the Edge Function secret `SEND_SMS_HOOK_SECRET`.
3. In Supabase Edge Functions > Secrets, set `TEXTLK_API_TOKEN` and `TEXTLK_SENDER_ID`. Use a sender ID approved for OTPs by Text.lk. TextLKDemo is for non-OTP testing. [Text.lk sender ID requirements](https://text.lk/docs/)
4. Enable the Send SMS hook and Phone sign-in in Supabase. Require SMS confirmation and keep the OTP length at six digits. Keep the resend interval at least 30 seconds on the server to match the app timer. [Supabase Send SMS Auth Hook](https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook)
5. Start Expo and test with a Sri Lankan mobile number you control. Verify that an incorrect code cannot sign in, the received code works, and signing out requires verification again.

### Shared Supabase project

- `get_daily_quiz(p_grade)` gives the one currently published quiz for the Colombo day. Its payload includes ordered questions, optional HTTPS images with Tamil alternative text, and options.
- `submit_daily_quiz` validates availability, grade, question and option membership, then returns the score, correct answers and Tamil explanations with any optional video IDs. The app validates and saves the result, using a persisted attempt key for retries. Managed quizzes default to 25 questions and can contain 5–50 questions. Saved 20-question results remain readable.
- The app shares the website's database. See the [operations guide](../web/supabase/QUESTION_BANK_OPERATIONS.md#rollout-and-recovery) for the migration order and release checks.

## Routes and student flow

| Route | Screen |
| --- | --- |
| `/` | Welcome, illustration, daily motivation, grade shortcuts, and benefits. |
| `/practice` | Grade 4 and Grade 5 selection. |
| `/about` | Purpose, daily practice, app version, and supplied academy details. |
| `/grade/[grade]` | Sri Lankan date, daily quiz status, and start, resume, or reopen results. |
| `/quiz/[grade]` | One question per screen, previous and next controls, question navigator, image enlargement, and Tamil confirmation when submitting or leaving an unfinished attempt. The bottom tabs are outside the quiz stack. |
| `/results/[grade]` | Points, percentage, answer counts, and encouragement. |
| `/review/[grade]` | Filterable correct, incorrect, and unanswered questions, options, and written or optional video explanations. |

Each quiz is keyed by grade, Colombo date, and immutable quiz ID. The dashboard restores today's saved attempt when the app is reopened. The same local result and its explanations can be opened from the dashboard or an attempt-specific route. A previously loaded quiz and saved written review work offline. Production submission requires connectivity and can be retried with the same saved answers. A quiz from an earlier date cannot be submitted after its publication day. The app validates local records and ignores obsolete or corrupt data.

AsyncStorage restricts a completed quiz to one attempt per installation while its record exists. This is a local practice rule. Reinstalling, clearing data, using a different device, or switching to the website can create another attempt. Anonymous Supabase callers have no shared student identity. Quiz text and written explanations are saved locally, while remote images depend on network access or the device's image cache.

## Configuration and organization

- Set the academy’s display name through `expo.extra.academy.name` in `app.json`. Update `expo.name` if the approved launcher name changes.
- Supply approved HTTPS logo and photo URLs through `logo` and `teacherPhoto`. The teacher card appears after `teacherName` and `teacherBio` are supplied.
- Supply approved Tamil contact and privacy copy through `contact` and `privacy`. Missing details stay hidden.
- The app bundles 400, 500, and 700 Noto Sans Tamil fonts, the Axzell logo, and the website's study photo. The font license is in `assets/fonts/OFL.txt`.

```text
assets/images, assets/fonts   Launcher artwork, splash, illustration, and Tamil type
src/app                       Expo Router tabs, grade stack, quizzes, results, review
src/components/layout         Safe-area screens and shared header
src/components/ui             Buttons, cards, progress, notices, and error states
src/features                  Home, grades, quizzes, results, review, and optional video
src/hooks                     Focus, date rollover, and saved-result loading
src/lib/supabase              Public Supabase client configuration
src/services                  Shared RPC adapter and isolated demo provider
src/storage                   AsyncStorage repository and write serialization
src/types, src/utils          Model, validation, Colombo date, and route helpers
src/constants                 Tamil copy, academy config, and design tokens
tests                        Focused automated checks
```

Added Expo-compatible dependencies `@expo/vector-icons`, `@react-native-async-storage/async-storage`, `expo-font`, `expo-splash-screen`, and `react-native-webview`. Attempts use AsyncStorage, so the starter's SQLite dependency is no longer needed.

## Video and child-directed release

On iPhone, iPad, and Android builds made with the EAS production profile, reviews display the written explanation. Android development builds can still open the optional YouTube player after the student taps watch. It uses the privacy-enhanced host, disables autoplay, requests Tamil, and unmounts on leaving the screen or moving the app to the background. Only the expected player navigation is allowed. A failed or restricted playback displays a Tamil message. [YouTube minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) · [YouTube player parameters](https://developers.google.com/youtube/player_parameters)

Anyone with an unlisted video link can share and view it outside the app. Future paid content would need an access-controlled host. Playback requires an internet connection and sends requests to YouTube, which can receive the player's referrer and request or device information. Playback carries third-party terms and privacy implications even with privacy-enhanced embedding. Review the approved privacy disclosure, target-audience settings and the appropriate child-directed designations before publishing. Review or disable unsuitable video integration before release. The app adds no advertising SDKs, fingerprinting, tracking, public profiles, or unnecessary device permission prompts. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/#kids-category) · [Google Play Families policies](https://support.google.com/googleplay/android-developer/answer/9893335) · [YouTube child-directed policies](https://developers.google.com/youtube/terms/developer-policies#j.-child-directed-api-clients)

## Verification

```sh
npm run typecheck
npm run lint
npm test
npx expo install --check
npx expo-doctor
npx expo export --platform all --output-dir dist
```

TypeScript, ESLint, all ten automated tests, Expo package compatibility, and Expo Doctor's 20 checks passed. Export produced Android, iOS, and web bundles. A Chromium run of the Expo web preview covered phone and tablet widths, both grade flows, Tamil fonts and navigation, answer changes, refresh recovery, the leave prompt, scoring, result restrictions, and review filters. Additional browser checks exercised offline written review, image enlargement, on-demand video and a simulated playback error. The exported app showed a Tamil configuration error when Supabase settings were missing. Production RPC request and error handling were tested against fixtures.

Device release checks include Tamil wrapping at larger accessibility fonts, Android hardware back, iOS back gesture, native splash and launcher artwork, persistence across process restart, offline review after restart, retry on a weak connection, and fullscreen playback on Android with an approved embeddable video. Confirm direct production RPC access against the approved Supabase project.

## iOS release

1. Apply the Supabase student account deletion migration. On TestFlight, use a disposable test account to confirm that **About → Delete account** removes its Supabase login and its local practice records. Verify that reopening the app requires sign-in and that a separate student’s records still work.
2. Use the live [privacy policy](https://axzelledu.com/privacy) and [support page](https://axzelledu.com/support) in App Store Connect. Both URLs are in `store.config.json`. Verify the public support address, review the privacy disclosure with the account owner, and complete Apple’s privacy and age-rating questionnaires.
3. Once phone auth and Text.lk are live, verify delivery on a device. For App Review, configure one organization-controlled test phone number and a unique six-digit test OTP with an expiry in Supabase. Give the reviewer the number, code, and sign-in steps privately in App Review Information. Keep it available through review and remove the test mapping afterward. Use a dedicated test account and sample data. If Daily Mathematics is included in the review notes, provide its separate test login. [Supabase test phone numbers](https://supabase.com/docs/guides/auth/testing-auth-flows) · [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
4. Confirm the bundle identifier in `app.json` and register it in the Apple Developer account. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the EAS `production` environment. From `app`, link the Expo project with `npx eas-cli@latest init`, run `npx eas-cli@latest build --platform ios --profile production`, and upload it with `npx eas-cli@latest submit --platform ios --latest`. [Expo submission guide](https://docs.expo.dev/submit/ios/)

## Google Play release

1. Create Axzell Education in Play Console and use the Android package `lk.arivuchittu.scholarship`. Build from `app` with `npx eas-cli@latest build --platform android --profile production`. Upload the first signed app bundle manually to **Testing → Internal testing**. [Expo Android submission guide](https://docs.expo.dev/submit/android/)
2. Deploy the website changes and verify the public [account deletion request page](https://axzelledu.com/delete-account). Use that URL and the [privacy policy](https://axzelledu.com/privacy) in Play Console. The support inbox handles external deletion requests after verifying account ownership. [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
3. Complete App access with a verified reviewer login, Data safety, Target audience and content, Content ratings, and the store listing. Verify ordinary users can sign in before rolling out to production. Personal accounts created after November 13, 2023 generally need a closed test with at least 12 testers opted in continuously for 14 days before applying for production access. [Google Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

The `AttemptRepository` and `QuizProvider` interfaces are the integration points for later authenticated synchronization. Parent accounts, multiple profiles, progress history, notification support, and payment features are future work.
