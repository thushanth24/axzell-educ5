# Axzell responsive and adaptive mobile design

This document describes the Expo SDK 58 / React Native 0.88 mobile application in `app/`, including its React Native Web preview. The separate Next.js website has its own layout.

## Direction C implementation

[Visual evidence and release limitations](VISUAL_IMPLEMENTATION.md) supersede prior visual examples. All five window classes stay unchanged. The 32-viewport matrix covers 12 routes in Chromium with separate phone and tablet 2× captures. The browser 200% text exercise changes CSS font sizes and line heights. It does not exercise the OS fontScale API.

- The daily card measures its own width after insets, navigation and gutters. Above 660 units adjusted for font scale it puts the action on the left and bottom-aligns the artwork on the right. Short windows can use the side composition from 540 units with small type, otherwise omit the art. Reserve the image box explicitly on both web and native.
- The Home shelf shows up to two compact or three wider previews. Recording grids use measured available width divided by 268 units adjusted for text size, capped at three columns. Compact rows allow multi-line titles. No empty items are inserted.
- Quiz controls share the footer width and stack for constrained reading widths. The question itself stays in one column. A wide workspace can keep the separate question index visible. The score ring caps only its internal percentage at 1.25×. Full score text and breakdown labels scale normally.

## Architecture

The responsive system uses logical React Native units (dp on Android, points on iOS, CSS pixels in the browser preview). The [window layout hook](src/hooks/use-responsive-layout.ts) uses `useWindowDimensions()` and `useSafeAreaInsets()` to recalculate usable dimensions, font scale, height, orientation, navigation format, and content constraints as the window changes.

| Width class | Logical window width | Typical layout |
| --- | --- | --- |
| Compact | <600 | Single column, bottom navigation, scrollable forms and sheets |
| Medium | 600–839 | Leading rail when height and readable width permit, single or dual panes based on actual content space |
| Expanded | 840–1199 | Leading rail and supporting panes, inline quiz navigator and two-column sign-in when readable |
| Large | 1200–1599 | Labeled sidebar when readable, workspace capped at 1120 |
| Extra large | ≥1600 | Labeled sidebar, workspace capped at 1280 |

Width class is derived from the live window width. Insets reduce usable width and height. A usable height below 480 is short. Navigation can use a rail from medium width when height is at least 360 (increased to 240 times the system font scale when that exceeds 360) and usable width divided by font scale is at least 480. A sidebar is used from large width if readable width is at least 900. The bottom bar remains available when side navigation would compete with the content. The navigation width and bottom bar height can grow with system text. The bar also measures its label heights to accommodate wrapping.

- `ScreenContainer` and `ScreenFrame` coordinate safe areas, scrolling, headers and footers. Reading screens cap content at 640. Workspace screens cap it at 960, 1120, or 1280 according to available size class. Horizontal padding is 12, 20, or 24 logical units.
- `AdaptiveColumns` measures its actual parent with `onLayout`. The usual pane minima are 360 and 280, with a 20-unit gap. Minimum pane widths grow with font scale. If the panes are too narrow or the height is short, they stack in a centered, reading-sized column.
- `PrimaryTabs` uses the same Expo Router JavaScript tabs navigator across native and browser platforms. The navigator changes its tab bar position and style while route identities and history stay stable. Native safe-area insets are allocated to the bar and its screen frame. This replaces the previously separate native and browser tab navigators to support live layout changes.
- Quiz questions and answers retain their normal reading order. A supporting question index uses the same selection operation as the modal question picker. Number buttons measure their own parent and derive column count from a font-aware minimum touch width. Short windows and text scales of 1.8 or higher place navigation actions inside the question scroll view. The fixed footer uses a reading-width maximum.
- Review uses a virtualized list of answer cards. The active filter is scrolled into view in the compact filter strip. Filters scroll horizontally on compact, short or text-constrained windows and wrap when wider, taller windows have sufficient effective reading width. Review and legal text retain a reading-width maximum.
- Sign-in uses one phone, OTP, and profile form state, one scrolling container, and a keyboard-avoiding view on iOS. The phone form has priority on short windows and the illustration is hidden there. It can sit alongside the phone form on wide windows. The form width is capped at 440. Images use cover or contain according to their content and the wide sign-in photo maintains a 4:3 aspect ratio.
- Practice, Grade, About and Results use supporting panes when their content fits. Practice includes a grade chooser and guide. Grade shows the chosen daily activity. Support, privacy, and fallback screens keep readable single-column content. The wider quiz workspace is available from expanded width when its effective reading width is at least 760 and height is sufficient.
- Overlays use compact sheets for secondary tasks where available and centered, constrained, scrollable dialogs for taller/wider content and short windows. Video continues to use the existing playback and orientation behavior.

Use the window hook rather than adding independent device or width checks. Use measured constraints for embedded components, and preserve the same route, storage, and form identities during resize. App configuration already enables iPad support and default orientation. Resizable and split-window behavior uses the reported window dimensions. The installed Expo/React Native stack provides safe-area insets but has no hinge/posture region integration in this application. Physical foldable hinge avoidance requires platform-level validation and a display-feature integration if a hinge occludes the content.

## Accessibility requirements

- Target WCAG 2.2 AA where applicable. Standard text contrast is at least 4.5:1 (3:1 for large text); important interactive boundaries and state indicators target 3:1. Use the shared palette and clear labels with icon or state cues.
- Use `AppText` and preserve native font scaling. Allow Tamil, translation, profile names and dynamic text to wrap. Keep text and control heights intrinsic.
- Maintain 48 × 48 logical minimum touch areas on both platforms. Buttons grow vertically when needed. Keep visible labels for navigation and meaningful accessibility labels for icon-only controls.
- Give interactive controls appropriate accessibility roles and selected, checked, busy or disabled states. Preserve keyboard focus behavior and logical traversal order. Use native safe areas at the top, sides and bottom as appropriate.
- Use scroll views for content that can exceed accessible height, preserve keyboard-safe input and recovery actions, and honor the system Reduce Motion preference with shared motion handling.
- Validate native VoiceOver, TalkBack, dynamic type, display scaling, system gestures, keyboard/IME, and safe-area behavior on target devices before making native compatibility claims.

## Design references

The architecture uses the React Native implementation appropriate to this mobile project. The Material canonical pane and navigation patterns inform layout selection, Apple guidance informs safe areas and adaptive sizing, and WCAG informs web and accessibility evaluation. Flutter's general adaptive design principles support the same window and input model.

- [Material 3 canonical layouts](https://m3.material.io/foundations/layout/canonical-layouts) and [Material 3 desktop components](https://m3.material.io/foundations/desktop/components). The requested Material layout overview URL was unavailable through the documentation reader.
- [Android adaptive apps](https://developer.android.com/develop/ui/compose/layouts/adaptive/get-started-with-adaptive-apps) and [window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes).
- [Apple HIG layout](https://developer.apple.com/design/human-interface-guidelines/layout).
- [React Native useWindowDimensions](https://reactnative.dev/docs/usewindowdimensions).
- [Flutter adaptive and responsive design](https://docs.flutter.dev/ui/adaptive-responsive).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) and [Expo Router JavaScript tabs](https://docs.expo.dev/router/advanced/tabs/).

## Device compatibility and actual verification

**Date:** 2026-12-19, Asia/Colombo. The visual environment is headless Chromium running the real Expo React Native Web preview. It uses simulated logical viewport sizes at device scale factor 1, a local student and quiz fixture, and intercepted recording data. Captures and the machine-readable matrix are under the local ignored directory `app/.expo/responsive-review/`.

The viewport matrix includes Home, Practice, Grade, Quiz, Results, Answer Review, Videos, About, Support, Privacy, missing-route fallback and phone sign-in. Each recorded viewport uses actual screenshots and horizontal document/control overflow checks. The local [machine-readable results](.expo/responsive-review/matrix.json) include the measured tab positions and document widths. Review's horizontal filter strip intentionally scrolls when the available space is limited. Portrait and rotated dimensions are captured by resizing the live viewport after loading each route.

| Requested logical portrait or landscape viewport | Rotated viewport | Width-class coverage | Browser screenshot and overflow result |
| --- | --- | --- | --- |
| 320 × 568 | 568 × 320 | Compact / compact | Pass |
| 360 × 640 | 640 × 360 | Compact / medium | Pass |
| 375 × 667 | 667 × 375 | Compact / medium | Pass |
| 390 × 844 | 844 × 390 | Compact / expanded | Pass |
| 393 × 852 | 852 × 393 | Compact / expanded | Pass |
| 412 × 915 | 915 × 412 | Compact / expanded | Pass |
| 430 × 932 | 932 × 430 | Compact / expanded | Pass |
| 600 × 960 | 960 × 600 | Medium / expanded | Pass |
| 768 × 1024 | 1024 × 768 | Medium / expanded | Pass |
| 820 × 1180 | 1180 × 820 | Medium / expanded | Pass |
| 1024 × 1366 | 1366 × 1024 | Expanded / large | Pass |
| 1280 × 800 | 800 × 1280 | Large / medium | Pass |
| 1600 × 1000 | 1000 × 1600 | Extra large / expanded | Pass |

Additional live-resized browser dimensions: 500 × 700, 839 × 700, 840 × 700, 1199 × 700, 1200 × 700, and 1599 × 900. These exercise split-width and class-boundary layouts. Together the 32 viewport sizes produce 384 route/viewport captures. The recorded matrix had no document or unintended control horizontal overflow after layout settled. Review the actual [learning screens](.expo/responsive-review/overview-learning.png), [account and content screens](.expo/responsive-review/overview-account-and-content.png), and [enlarged text captures](.expo/responsive-review/text-200-sheet.png).

### Interaction, enlarged text and contrast

| Browser fixture check | Actual result |
| --- | --- |
| Quiz answer selection and inline question index across live resize | Pass. The checked option remained selected, and jumping and continuing through questions succeeded. |
| Short landscape height (568 × 320) quiz navigation | Pass. The Next control was reachable in the scroll view and changed the question. |
| Question picker and submission confirmation at 320 × 568 and 1024 × 768 | Pass. The picker returned to a saved answer, and submission opened results. |
| Review filter from expanded to compact width | Pass. The selected status persisted. |
| Tab navigation and account deletion confirmation across resize | Pass. The route remained selected and the confirmation could be dismissed. |
| Phone, OTP and student profile form steps | Pass with intercepted authentication responses. Entered text survived resize, and reducing the phone form to 390 × 340 kept the scrollable submission action reachable. |
| Recording video overlay | Pass for opening, resizing and dismissing at 390 × 844, 844 × 390 and 1280 × 800 with external media requests blocked. |
| Browser 150% text simulation at 390 × 844 | Pass for Home, Practice, Quiz, Review, About and sign-in. |
| Browser 200% text simulation at 390 × 844 | All twelve route states captured and inspected. Result labels, quiz action labels, review status chips and tab labels were adjusted to wrap. Final bottom-bar captures at 390 × 844 and 320 × 568 show all wrapped labels. |
| Grade 5, image enlargement, high-density rendering and keyboard input | Pass. Image opening and dismissal were checked at 390 × 844 DPR 3 and 820 × 1180 DPR 2. Keyboard Enter selected an answer at 320 × 568, and submission opened the results at 1024 × 768 DPR 2. |
| Horizontal scrolling of compact review filters | Pass. The selected filter remained accessible after resizing. |

The text simulation enlarged rendered text and line boxes in Chromium while preserving the viewport. Native font-scale and assistive-technology settings require a native runtime. The keyboard-height exercise represents a constrained browser viewport; actual mobile keyboard behavior requires a device.

Measured shared color pairs using WCAG relative luminance include strong text on page (14.26:1), muted text on page (5.90:1), white on primary (7.51:1), green on mint (6.56:1), red on rose (6.60:1), strong control boundary on paper (3.61:1), and focus indicator on paper (4.13:1). These sampled pairs meet their applicable text or non-text contrast thresholds. Full WCAG conformance and native assistive-technology behavior require further validation.

| Environment | Validation | Result |
| --- | --- | --- |
| Expo web preview / Chromium | Actual viewport rendering, navigation placement, scrollable content and horizontal overflow | Simulated viewport coverage above |
| Android native bundle | Expo export | Pass (bundle generated) |
| iOS native bundle | Expo export | Pass (bundle generated) |
| Android phones and tablets, including foldables | Native emulator / physical device, system font settings, TalkBack, keyboard, cutouts, hinge features, hardware Back | Untested |
| iPhone and iPad models | iOS simulator / physical device, Dynamic Type, VoiceOver, safe area, IME, gestures, multitasking | Untested |
| Signed builds and installed native app | Live SMS verification, video playback and native lifecycle | Untested in this pass |

Lint, TypeScript, and the 10 existing quiz, storage, RPC, and player tests passed. Browser fixture results assess the responsive UI and local flows. Native bundle generation validates compilation. It does not establish runtime device compatibility.


## Phase 2 visual and interaction pass

The Phase 1 matrix and screenshots above are historical baseline evidence. Phase 2 retains the same window-class hook, screen frames and adaptive column architecture while refining typography, daily-card spacing, semantic states, the short-height Home and sign-in layout, and supporting learning content.

The Phase 2 [visual audit](UI_UX_AUDIT.md) contains findings from all 384 baseline captures and the before/after comparisons. A full release-web-export matrix of 384 updated screenshots was produced with the same 32 logical viewport sizes. The [updated matrix](.expo/phase2-review/after-final/matrix.json) and [final contact sheets](.expo/phase2-review/final-audit/) record the browser results. SDK alignment was followed by another [complete matrix](.expo/phase2-review/sdk-final/matrix.json), with 384 captures and zero unintended horizontal overflows. The [production readiness report](PRODUCTION_READINESS.md) identifies dependencies, performance measurements and remaining native validation tasks. Use [NATIVE_TESTING_CHECKLIST.md](NATIVE_TESTING_CHECKLIST.md) to complete verification on native devices.
