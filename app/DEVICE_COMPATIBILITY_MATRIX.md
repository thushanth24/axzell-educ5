# Device compatibility • 19 December 2026

**Blocked for installed builds.** On the Linux host, Java and /dev/kvm were present. PATH and SDK directory checks found no adb, emulator, sdkmanager, configured AVDs, Android licenses or Apple toolchain. USB enumeration found no phone or tablet. No paired wireless device or signed test build was available. Installing an Android SDK would require accepting its [license](https://developer.android.com/studio) on the developer's behalf. No cloud build was requested or submitted. APK/AAB and IPA runs total zero.

Every row has the same native status. Browser sizes are logical CSS pixels from the [Phase 2 matrix](.expo/phase2-review/sdk-final/matrix.json), with reverse orientations for the paired sizes. They represent layout coverage only.

| Target | Browser proxy | Installed | Priority checks on real hardware |
|---|---|---|---|
| Budget Android | 360×640 | Blocked | Memory, startup, low storage, scrolling, process death |
| Small Android | 320×568 | Blocked | IME, back, navigation bar, maximum font |
| Large Android | 412×915 | Blocked | Edge-to-edge, cutout, rotation |
| Android tablets | 600×960, 1280×800, 1600×1000 | Blocked | Split window, rail, keyboard |
| Small iPhone | 375×667 | Blocked | Keyboard and interactive back |
| Large iPhone | 390×844, 393×852, 430×932 | Blocked | Insets, home indicator, Dynamic Type |
| iPad Mini | 768×1024 approximation | Blocked | Compact multitasking |
| Standard iPad | 820×1180 | Blocked | Rotation, external keyboard |
| iPad Pro | 1024×1366 | Blocked | Resizable windows, large text |
| Foldable | 500×700 and widths bracketing 840/1200 | Blocked | Hinge occlusion, posture and activity recreation |

Use [native cases N01–N16](NATIVE_TESTING_CHECKLIST.md) and gates D1–D3 in [release checklist](RELEASE_CHECKLIST.md). Include minimum supported and current OS releases once the signed manifests are available. Record artifact, OS, model, RAM, screen, font scale, input method, assistive settings and redacted evidence per run. Recheck the final candidate even where Phase 2 passed.

## Accessibility

Browser evidence includes keyboard option selection, Tamil and English rendering, simulated 200% text on 12 routes and sampled [contrast](RESPONSIVE_DESIGN.md) including 5.90:1 muted/page and 4.13:1 focus/paper. The component target is 48 logical units. Native target measurements, text clipping, TalkBack, VoiceOver, announcement timing, focus order, modal focus return, switch input and system Reduce Motion remain unverified. Use N12–N14 with both languages, including errors and saved status.
