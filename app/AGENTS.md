This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Mobile design system

- Read [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) before creating or changing a screen. Use the shared tokens in `src/constants/theme.ts` and existing UI components. Add reusable variants only for a real use case.
- Read [RESPONSIVE_DESIGN.md](RESPONSIVE_DESIGN.md) for responsive architecture and verification. Use `ScreenContainer` or `ScreenFrame`, safe areas, and an appropriate scroll container. The shared Expo Router navigator adapts from bottom tabs to a leading rail or sidebar. Use pushed screens and focused overlays for tasks.
- Use `useResponsiveLayout` for width classes (<600, 600–839, 840–1199, 1200–1599, ≥1600), available height, safe-area dimensions, and system font scale. Use `AdaptiveColumns` for panes based on their measured available width. Keep forms and reading content constrained and use the same screen tree as the window changes.
- Avoid fixed screen dimensions and device-name branching. Allow long Tamil, translated and dynamic content to wrap. Preserve state during resize, orientation changes, and multitasking. Keep the keyboard and short-height scrolling behavior functional.
- Keep the primary action apparent, support Tamil and system font scaling, and use the 4-unit spacing grid. Allow wrapping for long labels, preserve a 48-unit touch target, and communicate states with labels or icons alongside color.
- Use the existing brand assets and a single icon family for controls. Use shared loading, empty, error, and saved states. Respect Reduce Motion and keep startup free of decorative delays.
- Verify the viewport matrix in RESPONSIVE_DESIGN.md for changed screens, including portrait, landscape, split-screen widths, dynamic resizing, enlarged text, keyboard and safe areas, contrast, accessible labels, 48-unit targets, scrolling, navigation, and relevant error states. Capture and inspect actual screenshots. Keep fixture accounts and data outside application code. Record actual results and identify native builds, emulators, physical devices, and browser simulations accurately.

## Visual quality and release review

- Use [VISUAL_IMPLEMENTATION.md](VISUAL_IMPLEMENTATION.md) as the approved Direction C implementation reference. [UI_UX_AUDIT.md](UI_UX_AUDIT.md) is historical. Keep the learning action prominent and the reported progress accurate. Use medium-weight question typography with sufficient Tamil line height, constructive review guidance and visible selection, focus, error and recovery states.
- Inspect real rendered captures before and after meaningful UI edits. Preserve the actual baseline and record the route, logical dimensions, text scale and fixture conditions. Review hierarchy and legibility as well as automated layout checks.
- Keep image, font and animation costs proportionate to the educational task. Reuse the established compressed assets, virtualized review lists and cached quiz state. Use Expo-compatible dependencies.
- Read [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md) and [NATIVE_TESTING_CHECKLIST.md](NATIVE_TESTING_CHECKLIST.md) before commercial release. Record actual native runs, package checks, release exports, API and storage verification and performance measurements. Browser simulations and successful bundle exports provide separate evidence. Run the native checklist on available supported devices and identify any pending environments accurately.

## Direction C maintenance

- Keep the official mark, lowercase wordmark, original landscape and warm gold action on forest. Keep question content free of decorative art. Preserve the radio-only selection state and show correctness only after grading.
- Centralize Tamil-first labels in src/constants/tamil.ts. Retain publisher-supplied names. Record outstanding linguistic and legal review separately. Use actual grade, recording and attempt data only. Never ship browser fixtures.
- Verify measured recording grids, short-height action visibility, long Tamil options, retry dialogs and the persisted submission lock. Compare rendered phone and tablet screenshots with the approved reference, including an enlarged-text run.
- Maintain the commercial HOLD until the release checklist is cleared by the responsible owners.
