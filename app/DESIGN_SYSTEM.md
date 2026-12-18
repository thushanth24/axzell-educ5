# Axzell mobile design system

## Approved Direction C

Use [implemented screens and comparisons](VISUAL_IMPLEMENTATION.md) as the current reference. The lowercase axzell education wordmark and official mark stay together. The original [paper-plane landscape](assets/images/flight.svg) is exported as a transparent 1440 × 640 WebP for the dashboard. Retain its 2.25 aspect ratio. Keep photography on the sign-in screen and decoration away from active assessments.

Use Tamil first for learner navigation, parent instructions, actions, status and accessibility labels. Use src/constants/tamil.ts for app copy. Keep supplied class names, titles, brand names and identifiers intact. Preserve the separately managed shared legal copy pending review. Check translations with a Sri Lankan Tamil educator. Keep the numerals used in the question bank.

- Reserve prominent gold on forest for the daily action and score or progress. Use dark evergreen on gold. Use blue #284977 on #E3EDFC for supporting information and quiz progress.
- Pair mint #DFF3E6, coral #FFE5D9 and soft blue with text, counts and icons for correct, incorrect and unanswered results. Selection during a quiz uses a radio dot. Only marked reviews identify correct answers.
- Give each of up to 24 questions one segment. Longer compatible sets use a continuous meter. The ring represents the saved result percentage. Include the actual score beside it and avoid competitive comparisons.
- Use a quiet cream note for motivation. Never infer streaks or past performance. Use local covers from existing subject words, with the paper plane for an unknown title. Never label a fallback as a video still.

## Product and visual direction

Axzell is a Tamil-medium scholarship practice app for Grade 4 and Grade 5 students. A parent or guardian supplies the phone number during sign-in. The interface supports short daily sessions, clear answer feedback, class recordings, and account controls a guardian can find.

The redesign uses an off-white reading surface, evergreen for primary study and score cards, paper for recordings and account controls, and warm gold for learning highlights. It uses the existing Axzell mark and study-room image. System fonts serve English text, and the bundled Noto Sans Tamil faces serve Tamil. Native navigation, quiz behavior, grade selection, authentication, data storage, and video access follow the existing application.

The original screens mixed large centered onboarding cards, unrelated illustrations, nested surfaces, a floating browser tab bar, and a launch sequence with a fixed delay. The updated layout brings the sign-in action into view, makes the question the first reading target in a quiz, and groups recordings and settings into clearly labeled rows. Text and icons distinguish selections and outcomes.

## Tokens

Use [src/constants/theme.ts](src/constants/theme.ts) as the source for UI values. React Native dimensions are logical units.

| Area | Standard |
| --- | --- |
| Surfaces | Page `#F4F7F5`, paper `#FFFFFF`, input `#F2F6F4`, forest `#104B3C` |
| Text | Strong `#16271E`, body `#28362E`, muted `#526258`, text on forest `#DFEDE1` |
| Actions | Evergreen `#105B43`, selected tint `#E2F3EB`, gold accent `#FFCF67` |
| Status | Mint with green text for success, coral with dark red text for errors and destructive actions, amber with dark text for warnings. Include an icon or explanatory label. |
| Spacing | 4, 8, 12, 16, 20, 24, 32, and 40. Use 12 for very narrow windows, 20 for compact windows, 24 for wider windows, and 16 for panel padding and normal section gaps, and 8 to 12 inside groups. |
| Radius | 8 for small details, 12 for controls and icon tiles, 16 for panels, and 20 for feature surfaces. Use pill radius for badges, progress tracks, and tab indicators. |
| Elevation | Use borders and surface tones for content. The shared overlay has one soft shadow. |
| Icons | Ionicons outlines at 20, 16 for supporting metadata, and 40-unit icon tiles. Fill selected controls where state benefits from it. The adaptive primary navigator uses the same Ionicons across platforms. |
| Touch targets | Shared control minimum 48 × 48. Primary buttons are at least 52 high. Let long labels wrap and expand the target. |
| Motion | 180 ms for local transitions, 220 ms for continuous progress, immediate updates for segments. Start reading and interaction as soon as startup is ready. Honor Reduce Motion. |

### Type scale

| Role | Size | System line height | Tamil line height | Typical use |
| --- | ---: | ---: | ---: | --- |
| Small | 13 | 20 | 22 | Date, field help, secondary metadata |
| Body | 16 | 24 | 26 | Descriptions, explanations, answer text |
| Label | 15 | 22 | 24 | Controls, rows, compact headings |
| Question | 20 | 30 | 32 | Medium-weight Tamil question stems and long informational headings |
| Heading | 20 | 28 | 32 | Section and panel headings |
| Title | 24 | 32 | 36 | Tab and feature headings |
| Hero | 30 | 38 | 44 | Sign-in and daily-practice headings |

Use `AppText` for visible text. Medium-weight question text improves extended Tamil reading while preserving a clear hierarchy. Use headings for shorter sections and labels for controls. Keep font scaling enabled. Use a larger line box for Tamil vowel marks. Avoid fixed text heights and ellipses for names, questions, and actions. A page title identifies the screen. Each section then has the smallest heading that makes its structure clear.

## Layout and navigation

See [RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md) for the window classes, component constraints, and actual validation matrix.

- `ScreenContainer` provides a safe-area header, a vertical scroll view, and an optional persistent footer. Use `ScreenFrame` when a list owns scrolling. Reading content is capped at 640 logical units. Workspace screens supply a wider content area with independently constrained panes.
- Home, Practice, Videos, and About share one Expo Router tab navigator on iOS, Android, and browser preview. Compact windows use a labeled bottom bar. Medium and expanded windows can use a leading rail, and larger windows can use a labeled sidebar. Routes, selection, and navigation history use the same navigator across window changes.
- Grade details, questions, results, and review are pushed screens. Keep one clear back action. The quiz question navigator is available inline when the window can accommodate both it and the reading area. The question picker and submit confirmation also remain available through the header. On short windows and at larger accessibility text sizes, the previous and next controls scroll with question content.
- The daily card uses compact internal padding on short and compact windows. Home previews recent recordings. Practice offers grade entry and the three-step learning guide. Grade summarizes the chosen activity and its device storage context.
- Sign-in explains the guardian verification step and displays the current verification stage. Short windows prioritize the editable form. Sign-in places the illustration and constrained form alongside one another when the window has sufficient width and height. On narrow or short windows, the image is compact and the form scrolls in a keyboard-aware container. OTP remains one accessible numeric input with paste and native one-time-code completion.
- Results prioritize reviewing missed questions when present. The status counts and score reflect actual quiz data, and the all-answers action remains available.
- Group related settings and recordings in panels with divider rows. Make the entire row the tap target. The full library presents a featured recording above responsive class grids. Wide results place review actions beside the summary. Preserve the virtualized review list and use wrapping filters on wider windows.
- Use `AdaptiveColumns` for related panes. It measures its parent and uses minimum pane widths, font scaling, and available height to decide when to arrange them horizontally. Keep a reading-sized single column when the panes cannot fit comfortably.

## Reusable components

| Component | When to use it |
| --- | --- |
| `AppText`, `Icon`, `IconTile` | Themed copy, decorative icons, and small visual anchors. Set headings and control labels for assistive technology. |
| `Button`, `IconButton` | Filled primary for the task, inverse on forest surfaces, secondary for a supporting action, plain for navigation or dismissal, and danger for a confirmed destructive operation. Keep inactive labels legible and use a visible busy indicator. Provide a label for every icon-only button. |
| `FormField` | Visible field label, native input, optional leading icon, focused boundary, and invalid boundary. Pair invalid states with text and retain the entered value on retry. Preserve the invalid boundary while focused. |
| `Panel`, `BrandSurface`, `Badge` | Group a coherent set of information on a paper surface. Use forest for the day's task and score feature. Badge text conveys grade or status when that information is needed. |
| `Overlay` | Small confirmations, media, and the question picker. Keep a clear dismissal, let long content scroll, and use the sheet pattern for compact secondary tasks. Short or wider windows use a centered dialog. |
| `AdaptiveColumns`, `useResponsiveLayout` | One source for window classes, usable space, navigation format, and adaptive pane behavior. Preserve stable screen and form state. |
| `LoadingState`, `EmptyState`, `ErrorState` | Announce loading. Explain meaningful empty and connection states and provide a recovery action when supported. An empty recording list stays reachable from Videos. |
| `Notice`, `ProgressBar` | Inline warning, error, or saved feedback and determinate progress. Keep status copy visible alongside color and motion. Announce saved answers using a quiet, inline confirmation. Show the actual answered count next to its meter. |
| `GradeSelection`, `AnswerOption`, `QuestionGrid` | Consistent indicators and accessibility semantics for selection in the learning workflow. Give keyboard-focused controls a visible boundary, distinguish the selected response and current question, and keep the active review filter within the compact scroll strip. |

## Design references

- The iOS, Android, iPadOS, and web skills informed touch targets, platform navigation, dynamic text, motion, and layout constraints. The React Native design skill informed feedback, reuse, and screen-reader order. The repositories were read as guidance. Their scripts were left unexecuted. [Platform Design Skills](https://github.com/ehmo/platform-design-skills) · [Mobile App Design](https://github.com/awesome-skills/mobile-app-design)
- Use stable, labeled top-level destinations and keep state and actions legible at compact widths. Axzell uses a fixed brand palette and a light appearance consistent with the existing app configuration. [Apple HIG tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [Apple HIG accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Material 3 navigation bar](https://m3.material.io/components/navigation-bar/guidelines) · [Android layout and navigation](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- Public examples informed focused onboarding steps, compact account rows, and useful empty-state comparisons. Axzell keeps its own layout, assets, and language. [Mobbin](https://mobbin.com/) · [Page Flows Android onboarding](https://pageflows.com/post/android/onboarding/duolingo/) · [Refero settings](https://refero.design/screens/7e64d495-6833-4f85-9981-5bd2b5e4b640)


## Verification and release

The earlier Phase 2 visual and production audit is documented in [UI_UX_AUDIT.md](UI_UX_AUDIT.md), [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md) and [NATIVE_TESTING_CHECKLIST.md](NATIVE_TESTING_CHECKLIST.md).

The December 19 adaptive-layout validation is documented in [RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md). The earlier design-system review is retained below as historical context.

The earlier implementation was rendered in the Expo browser preview and inspected at 320 × 640, 390 × 844, and 768 × 1024. The preview used intercepted auth and recording requests and the existing quiz fixtures. The offline walkthrough used the production quiz adapter with intercepted RPC responses. This covered profile setup, grade selection, answering and resuming, submission and retry, results and filters, recording playback UI and retry, support, privacy, deletion confirmation, and loading, empty, error, and missing-screen states.

Review captures are saved locally under `app/.expo/design-review`. The numbered overview images group the phone and tablet captures. The browser checks included 125% zoom, focused form scrolling at a reduced viewport height, and horizontal overflow checks. Core text and state color pairs were measured against WCAG AA text contrast thresholds.

Before releasing a signed build, verify live phone verification, video playback, native safe areas and IME behavior, VoiceOver and TalkBack, larger system text, Reduce Motion, and Android Back on physical devices. Browser zoom and browser media fixtures cover the layout and interaction only. They cannot exercise system accessibility services or native video behavior.
