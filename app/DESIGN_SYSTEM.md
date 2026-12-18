# Axzell mobile design system

## Product and visual direction

Axzell is a Tamil-medium scholarship practice app for Grade 4 and Grade 5 students. A parent or guardian supplies the phone number during sign-in. The interface supports short daily sessions, clear answer feedback, class recordings, and account controls a guardian can find.

The redesign uses an off-white reading surface, evergreen for primary study and score cards, and warm gold for highlights. It uses the existing Axzell mark and study-room image. System fonts serve English text, and the bundled Noto Sans Tamil faces serve Tamil. Native navigation, quiz behavior, grade selection, authentication, data storage, and video access follow the existing application.

The original screens mixed large centered onboarding cards, unrelated illustrations, nested surfaces, a floating browser tab bar, and a launch sequence with a fixed delay. The updated layout brings the sign-in action into view, makes the question the first reading target in a quiz, and groups recordings and settings into clearly labeled rows. Text and icons distinguish selections and outcomes.

## Tokens

Use [src/constants/theme.ts](src/constants/theme.ts) as the source for UI values. React Native dimensions are logical units.

| Area | Standard |
| --- | --- |
| Surfaces | Page `#F4F5EF`, paper `#FFFFFF`, input `#F6F7F1`, forest `#13382A` |
| Text | Strong `#16271E`, body `#28362E`, muted `#526258`, text on forest `#DFEDE1` |
| Actions | Evergreen `#196044`, selected tint `#E7F0E7`, gold accent `#EDC36A` |
| Status | Mint with green text for success, rose with red text for errors and destructive actions, amber with dark text for warnings. Include an icon or explanatory label. |
| Spacing | 4, 8, 12, 16, 20, 24, 32, and 40. Use 20 for screen gutters, 16 for panel padding and normal section gaps, and 8 to 12 inside groups. |
| Radius | 8 for small details, 12 for controls and icon tiles, 16 for panels, and 20 for feature surfaces. Use pill radius for badges, progress tracks, and tab indicators. |
| Elevation | Use borders and surface tones for content. The shared overlay has one soft shadow. |
| Icons | Ionicons outlines at 20, 16 for supporting metadata, and 40-unit icon tiles. Fill selected controls where state benefits from it. Native iOS tabs use SF Symbols. |
| Touch targets | Shared control minimum 48 × 48. Primary buttons are at least 52 high. Let long labels wrap and expand the target. |
| Motion | 180 ms for local transitions, 220 ms for determinate progress. Start reading and interaction as soon as startup is ready. Honor Reduce Motion. |

### Type scale

| Role | Size | System line height | Tamil line height | Typical use |
| --- | ---: | ---: | ---: | --- |
| Small | 13 | 20 | 22 | Date, field help, secondary metadata |
| Body | 16 | 24 | 26 | Descriptions, explanations, answer text |
| Label | 15 | 22 | 24 | Controls, rows, compact headings |
| Heading | 20 | 28 | 32 | Section and question headings |
| Title | 24 | 32 | 36 | Tab and feature headings |
| Hero | 30 | 38 | 44 | Sign-in and daily-practice headings |

Use `AppText` for visible text. Keep font scaling enabled. Use a larger line box for Tamil vowel marks. Avoid fixed text heights and ellipses for names, questions, and actions. A page title identifies the screen. Each section then has the smallest heading that makes its structure clear.

## Layout and navigation

- `ScreenContainer` provides a safe-area header, a vertical scroll view, and an optional persistent footer. Use `ScreenFrame` when a list owns scrolling. Both constrain reading content to 640 while using the full available viewport on a phone.
- Home, Practice, Videos, and About are equal-level destinations. Native tabs own the iOS and Android system bar. The Expo browser preview uses a flat bottom bar with the same labels and order.
- Grade details, questions, results, and review are pushed screens. Keep one clear back action. In a running quiz the question index, progress track, question navigator, and finish controls stay in the header or footer.
- The sign-in form scrolls under the keyboard-safe header. OTP is one accessible numeric input that supports paste and native one-time-code completion. The image is constrained above the form and gets shorter on compact heights.
- Group related settings and recordings in a single panel with divider rows. Make the entire row the tap target. For a recording, use title and date with a play icon. Preserve the virtualized review list.

## Reusable components

| Component | When to use it |
| --- | --- |
| `AppText`, `Icon`, `IconTile` | Themed copy, decorative icons, and small visual anchors. Set headings and control labels for assistive technology. |
| `Button`, `IconButton` | Filled primary for the task, inverse on forest surfaces, secondary for a supporting action, plain for navigation or dismissal, and danger for a confirmed destructive operation. Provide a label for every icon-only button. |
| `FormField` | Visible field label, native input, optional leading icon, focused boundary, and invalid boundary. Pair invalid states with text and retain the entered value on retry. |
| `Panel`, `BrandSurface`, `Badge` | Group a coherent set of information on a paper surface. Use forest for the day's task and score feature. Badge text conveys grade or status when that information is needed. |
| `Overlay` | Small confirmations, media, and the question picker. Keep a clear dismissal, let long content scroll, and use the sheet pattern for compact secondary tasks. |
| `LoadingState`, `EmptyState`, `ErrorState` | Announce loading. Explain meaningful empty and connection states and provide a recovery action when supported. An empty recording list stays reachable from Videos. |
| `Notice`, `ProgressBar` | Inline warning, error, or saved feedback and determinate progress. Keep status copy visible alongside color and motion. |
| `GradeSelection`, `AnswerOption`, `QuestionGrid` | Consistent indicators and accessibility semantics for selection in the learning workflow. |

## Design references

- The iOS, Android, iPadOS, and web skills informed touch targets, platform navigation, dynamic text, motion, and layout constraints. The React Native design skill informed feedback, reuse, and screen-reader order. The repositories were read as guidance. Their scripts were left unexecuted. [Platform Design Skills](https://github.com/ehmo/platform-design-skills) · [Mobile App Design](https://github.com/awesome-skills/mobile-app-design)
- Use stable, labeled top-level destinations and keep state and actions legible at compact widths. Axzell uses a fixed brand palette and a light appearance consistent with the existing app configuration. [Apple HIG tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) · [Apple HIG accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [Material 3 navigation bar](https://m3.material.io/components/navigation-bar/guidelines) · [Android layout and navigation](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- Public examples informed focused onboarding steps, compact account rows, and useful empty-state comparisons. Axzell keeps its own layout, assets, and language. [Mobbin](https://mobbin.com/) · [Page Flows Android onboarding](https://pageflows.com/post/android/onboarding/duolingo/) · [Refero settings](https://refero.design/screens/7e64d495-6833-4f85-9981-5bd2b5e4b640)


## Verification and release

The implementation was rendered in the Expo browser preview and inspected at 320 × 640, 390 × 844, and 768 × 1024. The preview used intercepted auth and recording requests and the existing quiz fixtures. The offline walkthrough used the production quiz adapter with intercepted RPC responses. This covered profile setup, grade selection, answering and resuming, submission and retry, results and filters, recording playback UI and retry, support, privacy, deletion confirmation, and loading, empty, error, and missing-screen states.

Review captures are saved locally under `app/.expo/design-review`. The numbered overview images group the phone and tablet captures. The browser checks included 125% zoom, focused form scrolling at a reduced viewport height, and horizontal overflow checks. Core text and state color pairs were measured against WCAG AA text contrast thresholds.

Before releasing a signed build, verify live phone verification, video playback, native safe areas and IME behavior, VoiceOver and TalkBack, larger system text, Reduce Motion, and Android Back on physical devices. Browser zoom and browser media fixtures cover the layout and interaction only. They cannot exercise system accessibility services or native video behavior.
