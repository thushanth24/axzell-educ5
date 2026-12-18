# Native device testing checklist

## Environment and current status

Date: 19 December 2026. The audit host is Fedora Linux x86-64 with Java and an accessible `/dev/kvm`. No Android SDK, `adb`, `emulator`, `avdmanager`, or configured Android virtual device was found in PATH or the checked SDK directories. USB enumeration did not show a connected Android or iOS mobile device. Xcode and `xcrun` are unavailable on this Linux system.

Actual Android and iOS builds could not be installed or run here. Expo bundle exports and Chromium verification are recorded separately in [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md). Each native checklist item below is pending. Complete it with an organization-controlled disposable test account and approved test quiz content.

## Prepare a native test environment

### Android development build

1. Install Android Studio and a compatible Android SDK using the [Expo Android environment guide](https://docs.expo.dev/workflow/android-studio-emulator/). Install a supported system image and create at least a compact phone and a tablet AVD. A physical affordable or mid-range Android phone is important for measuring performance.
2. Set up SDK tool paths. Confirm `adb version` and `emulator -list-avds` work. Start an emulator with `emulator -avd <AVD_NAME>` or attach a USB-debugging-enabled test phone and run `adb devices -l`.
3. From the repo's `app/` directory use Node.js 24 LTS, run `npm ci`, and configure `.env.local` with the approved test Supabase URL and public publishable key. Use `EXPO_PUBLIC_QUIZ_DATA_MODE=mock` for isolated quiz UI tests and `supabase` for the real API pass.
4. Run `npx expo run:android`. This generates native projects through Expo's Continuous Native Generation and installs a local debug build. On subsequent sessions run `npx expo start` and open the installed app.
5. Use an approved preview or internal-track build for release-specific configuration. The existing EAS production profile targets the internal Google Play track on submission. Building and submitting are distinct operations. Coordinate with the account owner before store submission.

### iOS / iPadOS development build

1. Use a Mac with Xcode, the appropriate simulator runtimes, and the Expo environment configured according to [Expo iOS Simulator](https://docs.expo.dev/workflow/ios-simulator/).
2. Run `xcrun simctl list devices available`. Start a supported iPhone and iPad simulator. For a physical device, enable Developer Mode and configure the project's signing with the account owner.
3. From `app/` run `npm ci`, configure the approved test environment, and run `npx expo run:ios` to install a local development build.
4. Repeat the production-specific checks in an approved TestFlight build. Current EAS production configuration uses Supabase quiz data and hides external answer-explanation videos. Class recording availability and its playback behavior must be verified against the approved child-directed release policy.

See [Expo local app development](https://docs.expo.dev/guides/local-app-development/) and [Expo production builds](https://docs.expo.dev/build/setup/).

## Device coverage matrix

| Device class | Minimum representative environment | Status |
| --- | --- | --- |
| Small Android | 320–360 logical width, small height; physical low-end phone if available | Pending |
| Typical Android | 390–430 logical width, mid-range physical phone | Pending |
| Android tablet | 600–1024 logical width, landscape and split-screen | Pending |
| Android foldable | Folded and unfolded displays, hinge posture and resizing | Pending |
| Small iPhone | Supported compact iPhone simulator or physical device | Pending |
| Typical iPhone | Supported notched iPhone | Pending |
| Large iPhone | Supported Pro Max-size iPhone | Pending |
| iPad | iPad Mini plus iPad/iPad Air/Pro-size simulator or device, multitasking | Pending |

Choose API levels and OS versions from the supported release manifest and current store requirements. Record the actual device model, OS version, build version, available logical window, text size, density and tester.

## Native functional and visual test cases

Record Pass, Fail or Blocked for each applicable device. Attach screenshots or short recordings at the named steps.

| ID | Steps | Expected result |
| --- | --- | --- |
| N01 | Cold-launch three times, then warm-launch after backgrounding. | Correct launcher and splash, Tamil fonts loaded, usable screen without prolonged blank screen, duplicate launch or stalled spinner. Record cold and warm timings. |
| N02 | Phone entry, invalid number, request OTP, incorrect and correct OTP, resend timer, profile name and grade selection. Rotate and open/close the keyboard during each step. | Accessible errors, retained text, visible primary action, working numeric/one-time-code input, correct grade and profile. |
| N03 | Sign in, force-stop/terminate, relaunch, then sign out and relaunch. | Stored session and profile restore where valid; sign-out requires verification again. |
| N04 | Home and Practice with published, unpublished, started and completed quizzes. | Correct grade, date, status, question count and Start/Resume/Results action. |
| N05 | Enter Grade 4 and Grade 5 quiz, select/change answers, navigate next/previous and question grid; rotate before and after saving. | Selected answer, question index and saved state persist; progress counts match; no clipped Tamil. |
| N06 | Attempt Android hardware Back and iOS back gesture during unanswered and in-progress quiz states. Cancel and confirm leave. | Expected navigation and leave dialog; saved progress remains recoverable. |
| N07 | Submit a partial attempt; simulate slow and lost network during submission, then retry. | No duplicate submission, retained answers, understandable error, correct results and review status counts. |
| N08 | Use all review filters, scroll long question cards, open/dismiss a question image, verify written explanations. | Selected filter visible, correct/incorrect/unanswered data accurate, contained images, no list overlaps. |
| N09 | Open applicable class recording and explanation video, interrupt connection, retry, close and background/foreground. | Playback and recovery follow approved platform policy, safe-area close control remains available and orientation restores correctly. |
| N10 | Visit About, Support, Privacy and missing-route fallback. Open deletion dialog and cancel. On a disposable account only, confirm deletion and validate server/local removal. | Clear navigation, readable legal text, visible support contact, accurate deletion confirmation and account isolation. |
| N11 | Test portrait, landscape, Android multi-window, iPad multitasking and foldable posture changes, including an active form/quiz. | Layout adapts without state loss; safe-area and hinge regions do not obstruct important controls. |
| N12 | Enable maximum practical Android font scale and display size, and iOS Larger Text including accessibility sizes. | Text and Tamil vowel marks wrap without clipping; controls remain reachable; navigation labels and question numbers legible. |
| N13 | TalkBack and VoiceOver: move through all tabs, quiz options, review filters, inputs, modal dismissal, errors and saved announcements. | Correct roles, labels, selected/checked/disabled/busy states and logical reading order; focus stays in modal and returns following dismissal. |
| N14 | Enable Reduce Motion; repeat sign-in, quiz transitions, progress and overlays. Test keyboard or switch-control navigation where applicable. | Motion respects setting, focus visible, actions operable without touch, no timed interaction requirement. |
| N15 | Disable networking during an already-loaded quiz, answer and resume after process restart, inspect saved written review and reconnect. | Local data remains accurate, missing remote media has a recovery state, submission retry remains safe. |
| N16 | Open long review and recording lists on an affordable physical Android phone; repeatedly enter/exit quiz and video. | Smooth touch scrolling and transitions under normal load, memory recovers after closing player, no ANR or process death. Record traces and observed limits. |

## Capture and performance evidence

On Android, use `adb shell getprop ro.product.model`, `adb shell getprop ro.build.version.release`, `adb shell wm size`, and `adb shell wm density` to describe the device. Capture PNGs with `adb exec-out screencap -p > <case>.png`, record a flow with `adb shell screenrecord /sdcard/axzell-test.mp4` and pull using `adb pull /sdcard/axzell-test.mp4`. Use Android Studio Profiler, System Trace or Perfetto for CPU, frame timing and memory. Capture `adb shell dumpsys meminfo lk.arivuchittu.scholarship` and `adb shell dumpsys gfxinfo lk.arivuchittu.scholarship` before and after repeat navigation. Collect a cold timing using `adb shell am force-stop lk.arivuchittu.scholarship` then `adb shell am start -W -n lk.arivuchittu.scholarship/.MainActivity` and measure the time to the useful, interactive screen separately. Use the package and launcher activity from the installed manifest if different.

On a Mac, capture iOS Simulator screenshots with `xcrun simctl io booted screenshot <case>.png`. Use Xcode Instruments Time Profiler, Allocations and Core Animation on supported hardware. Record installed-app launch timing and actual low-memory or thermal observations. Use device Settings for accessibility font scale, Reduce Motion, VoiceOver, and TalkBack. Inspect safe areas with notches and system bars in both orientations.

Before release, attach the actual device matrix and evidence to the release assessment and retest corrected issues.


## Phase 4 provisioning runbook • pending owner setup

Run from app with the repository's package-lock.json. [SDK 58](https://docs.expo.dev/versions/v58.0.0/) specifies Android compile 37 / target 36 and iOS 16.4+ with Xcode 26.4+. Check the generated candidate for any higher module minimum. Use Node 24 LTS, npm, Git and JDK 17 for Android. Use separate devices or emulators for testing. This checkout uses the store identifiers, so avoid replacing a learner's installation.

1. Install [Android Studio](https://developer.android.com/studio) on the SDK host after the owner accepts licensing. In SDK Manager install Platform 37, current Build Tools, command-line tools (latest), platform-tools and emulator. Allow Gradle to resolve the project's NDK/CMake requirements. In Fedora enable virtualization and check KVM access. Set ANDROID_HOME to the SDK Manager path. The defaults below assume Linux x86-64.
2. Create the AVD through Device Manager → Create Virtual Device, choose a compact Pixel and a tablet with Google APIs. Alternatively run these [environment setup](https://docs.expo.dev/workflow/android-studio-emulator/) commands, reviewing licenses interactively.

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
java -version
sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-37" "emulator" "system-images;android-36;google_apis;x86_64"
avdmanager list device
avdmanager create avd -n AxzellPhone -k "system-images;android-36;google_apis;x86_64" -d pixel_4
emulator -accel-check
emulator -list-avds
emulator -avd AxzellPhone
```

3. On a dedicated phone tap Build number seven times, enable Developer options and USB debugging, connect a data cable and authorize this computer. Confirm the device status is device, not unauthorized. In a second terminal with the same PATH run the following. Revoke USB debugging authorizations after testing.
4. Set .env.local to disposable staging credentials as above. Verify the backend privately before requesting OTP. Use the [local debug build](https://docs.expo.dev/guides/local-app-development/) path for this checkout. It currently has no expo-dev-client dependency.

```bash
npm ci
adb devices -l
npx expo run:android --device
# For a subsequent Metro session on one attached Android device
adb reverse tcp:8081 tcp:8081
npx expo start
```

5. On macOS install Xcode 26.4+ and its platform runtimes, command line tools and CocoaPods. Open Xcode once, finish component setup, add the authorized Apple developer account, pair the unlocked phone, trust the Mac and enable Developer Mode when prompted. Verify the team can provision the existing identifier. Select the registered device in the CLI and approve signing in Xcode if required.

```bash
xcodebuild -version
pod --version
xcrun simctl list devices available
xcrun devicectl list devices
npm ci
npx expo run:ios --device
```

6. For a custom Expo development client on an approved development branch, run `npx expo install expo-dev-client`, rebuild using the chosen run command and use `npx expo start --dev-client`. Only production exists in eas.json. For optional [EAS development builds](https://docs.expo.dev/build/eas-json/) add this sibling under build after reviewing the development environment and installing the client. Do not inherit production credentials.

```json
"development": {
  "developmentClient": true,
  "distribution": "internal",
  "environment": "development",
  "env": { "EXPO_PUBLIC_QUIZ_DATA_MODE": "supabase", "EXPO_PUBLIC_HIDE_EXTERNAL_VIDEO": "true" }
}
```

7. With separate cloud-build authorization use `npx eas-cli@latest whoami` and `npx eas-cli@latest project:info`. For iOS ad hoc registration use `npx eas-cli@latest device:create` before building. After adding the profile use `npx eas-cli@latest build --profile development --platform android` or replace android with ios. No cloud job was initiated.
8. For [TestFlight](https://developer.apple.com/testflight/) verify team, App Store Connect record, bundle ID, remote build counter, capabilities, privacy declarations, encryption response, support contact and review notes. With explicit build authorization use `npx eas-cli@latest build --profile production --platform ios`. Keep automatic submission off. After separate upload approval select the exact signed artifact, verify processing and compliance, add authorized internal testers and validate installation through TestFlight. External testing requires separate review and approval. Do not use production data for destructive QA.
