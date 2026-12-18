# Release performance • 19 December 2026

**Blocked for device measurements.** No lower-end Android runtime was available. There is no measured native speedup.

| Measurement | Evidence |
|---|---|
| Phase 3 production-mode export with fixture HTTPS configuration and external explanations hidden | Android Hermes 3,559,701 bytes, iOS Hermes 3,571,899 bytes. Entry bytecode alone excludes the native runtime, assets and packaging. |
| Phase 2 browser cold navigation | 390×844, cached fixture profile, cache-disabled resources, uncompressed loopback. Median 0.653 s local and 13.197 s at 4× CPU slowdown, 150 ms latency and 200 KB/s. Three runs each to visible Start Quiz after overlay dismissal. |
| Browser data and memory | Around 2.4 MB transferred per cold navigation and 20–31 MB sampled JS heap. [Raw Phase 2 samples](.expo/phase2-review/sdk-interactions/performance.json). No device RAM or leak conclusion. |
| Failure latency | Chromium grade request held until the app aborted it at 12.000 s. Try Again recovered with a fixture response. This measures the timeout path only. |
| Repeated storage enumeration | 100 scans before, 1 after. A one-entry lookup hint now avoids enumerating the device keyspace on every repeated same-day lookup. Persisted data is still read and validated each time. |

Reproduce the enumeration count using the in-memory Storage in tests/quiz.test.mjs. Insert 1,000 unrelated keys, cache the Grade 4 mock for 2026-11-27, then await findDay for that grade, date and demo mode 100 consecutive times on one repository. Count getAllKeys calls. The regression test also changes the index and evicts storage. No wall-clock or battery improvement is inferred.

## Missing measurements • gate D3

On a budget physical Android phone use the [profiling commands](NATIVE_TESTING_CHECKLIST.md) on the same signed artifact and data. Collect ten cold launches and ten warm resumes, interactive screen times for quiz, review and recordings, time to first video frame, transferred bytes and stalls on Wi-Fi and throttled mobile. Trace long-list scrolling, animation frame deadlines, rotation and player transitions. Compare PSS and retained WebViews before and after ten cycles. Record medians, worst runs, thermal state, process kills and ANRs. Investigate regressions against the last accepted device baseline before sign-off. Measure installed size and download size from the store build.

## Phase 4 export

The final fixture release export produced 3,563,257 bytes of Android Hermes entry bytecode and 3,575,293 bytes on iOS. Public sample playback resumed with a four-second offset in Chromium. This is a recovery check, not a startup or throughput benchmark. Native profiling remains blocked.
