# Phase 2 — Mobile UI and UX audit

Audit date: 19 December 2026 (Sri Lanka time). Scope: the Axzell Education Expo mobile app and its React Native Web preview.

## Baseline evidence

All **384** Phase 1 route/viewport images were inspected as twelve labelled sheets of 32 screenshots. The image dimensions and unique route/viewport combinations were checked against the original matrix. Representative compact, landscape and tablet images were also examined at their original resolution. The Phase 1 screenshots remain in `.expo/responsive-review/`. The Phase 2 baseline contact sheets are in [baseline-audit](.expo/phase2-review/baseline-audit/).

The baseline routes covered Home, Practice, Grade, Quiz, Results, Answer Review, Videos, About, Support, Privacy, the missing-route screen and the phone sign-in step. Captures use a local example student, sample quiz and intercepted recordings. OTP, profile, confirmations, playback and error states require separate interaction captures.

## Benchmarks reviewed

The following public product and design material informed the audit. It describes interaction and layout principles which can be applied to Axzell's existing learning workflow.

| Reference | Application to Axzell |
| --- | --- |
| [Duolingo tab refinement](https://blog.duolingo.com/core-tabs-redesign/) and [teaching method](https://blog.duolingo.com/duolingo-teaching-method/) | Consistent screen hierarchy, an obvious activity, clear progress and focused practice. |
| [Khan Academy mastery](https://support.khanacademy.org/hc/en-us/articles/115002552631-What-are-Course-and-Unit-Mastery) | Make measured learning progress and review needs easy to understand. Axzell uses actual quiz scores and answered counts. |
| [Quizlet practice tests](https://help.quizlet.com/hc/en-ca/articles/25946589648013-Studying-with-Practice-Tests) | Keep completing the assessment, seeing its results and reviewing explanations distinct and understandable. |
| [Brilliant interactive learning](https://brilliant.org/faq/) | Prioritize readable problems, thoughtful selection and explanations. |
| [Google Classroom](https://edu.google.com/workspace-for-education/products/classroom/made-for-teaching/) | Organize learning resources by class and make the current task prominent. |
| [Mobbin](https://mobbin.com/) and [Page Flows](https://pageflows.com/) | Public design resources for evaluating task flows, navigation and onboarding. Mobbin's public landing page was accessible. Page Flows and its Duolingo onboarding page were unavailable to the research reader. |
| [Material 3](https://m3.material.io/), [Android adaptive Material guidance](https://developer.android.com/codelabs/adaptive-material-guidance), [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Apple layout](https://developer.apple.com/design/human-interface-guidelines/layout), [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Consistent surfaces, type hierarchy, logical space constraints, contrast, visible focus, target size and text scaling. |

Product principles are used within Axzell's own evergreen, parchment and gold identity, with its existing licensed Tamil fonts and brand imagery. The assessment remains a daily scholarship-practice test. There are no new scoring rules, timers, streaks, rewards or engagement requirements.

## Prioritized observations and changes

Priority reflects the consequence for a student's ability to understand or complete a task, including the effect on smaller windows.

| Priority | Screen or component | Baseline visual finding | Phase 2 change |
| --- | --- | --- | --- |
| P1 | Home | At 320 × 568 the large heading and dark card dominated the page. At 568 × 320 the action required scrolling. On expanded screens the single narrow tip left the supporting pane underused. | A restrained title, shorter daily card, compact landscape header, and directly reachable class-recordings shortcut give the task and optional resources clear roles. |
| P1 | Practice, Grade | The study card, generic encouragement and separate procedure rows were visually disconnected. Grade detail used a single small card on very wide windows. | An organized practice guide uses the existing three learning steps. The grade detail uses the same measured two-pane layout and guide. The copy accommodates variable question counts. |
| P1 | Quiz | Bold Tamil questions were visually dense on small phones. The answered count was buried in the header and selection guidance was only an accessibility label. Wide question-grid selection was subtle. | Medium-weight 20-unit Tamil question type with 32-unit line height, visible selection guidance, answered progress alongside its meter, clearer current item and selected/focused response states. The saved message uses a quiet live status. A visible Finish Quiz label is provided on expanded layouts. |
| P1 | Results | The percentage and counts were legible but the generic action stack competed with the learning priority. Wide layouts had an isolated group of buttons. | A score summary with meaningful status cells and an actionable learning panel. Missed questions are the primary next step when present, and review all answers remains available. |
| P1 | Answer Review | The compact filter strip hides some statuses until scrolled. Long bold prompts and nested option surfaces make review feel dense; the active filter could open partly outside the visible portion. | Focused question type, quieter unselected rows, shorter status-chip styling, visible focus, and scroll-to-selected filters when a horizontal strip is used. Explanations and correct/incorrect/unanswered labels remain available. |
| P1 | Sign-in | The image consumed scarce landscape height; the guardian did not have a visible explanation of what happens after entering a number. Disabled buttons had low-opacity text. | Short windows give the phone form priority, with the existing image on taller/wider layouts. The six-digit code explanation, visible verification steps, readable inactive action and invalid field boundary clarify the process. |
| P2 | Videos | The latest recording looked like another quiz panel, while class list rows already used a useful compact pattern. | A distinct paper media feature with a play icon, class/date metadata and filled watch action. Existing ordered class sections and one-tap row playback are retained. |
| P2 | About | Support and Account headings were too muted relative to the profile and list rows. | Consistent section headings and existing grouped controls, including visibly destructive account deletion. |
| P2 | Support | The contact email was below the help copy and took scrolling to reach on small screens. | The selectable contact information is at the top; the approved support text remains verbatim. |
| P2 | Privacy | Dense Tamil sections were constrained appropriately but strongly weighted headings competed with the copy. | Medium-weight section headings, preserved text and bounded reading column. |
| P2 | Missing route | Recovery appeared as a small card at the top of a mostly empty viewport. | Centered, bounded recovery state with contextual help and an explicit full-width Home action. |
| P2 | Shared controls | Disabled and busy opacity, focus visibility in question controls, and uneven recovery actions reduced clarity. | Contrast-preserving inactive controls, steady busy labels, state-specific question/grade/filter focus and shared recovery actions. |
| P2 | Navigation | Stable destinations and rail/sidebar fit were strengths. Large selected sidebar item used its library default background. | Align selected sidebar tint with the theme and retain a measured, wrapping bottom bar. |
| Release | Native devices and real learning sessions | Phase 1 captures were browser-only. They cannot demonstrate native rendering, TalkBack, VoiceOver, system keyboard or installed app performance. | [Native testing checklist](NATIVE_TESTING_CHECKLIST.md) and [release assessment](PRODUCTION_READINESS.md) record the available evidence and outstanding native tests. |

The baseline palette, icon family, readable width constraints and native-appropriate target sizes were strong foundations. Dark daily practice and score surfaces remain reserved for learning priorities. Lower-priority help and recordings use paper and subtle borders. Empty space on sparse single-purpose screens is retained where additional content would be distracting.

## Component review

Buttons use one shared geometry, explicit primary/secondary/destructive roles, 48-unit minimum targets and clear focus and busy states. Cards use the existing paper, forest and tinted status hierarchy. Headers, tabs, rails and sidebars continue to use one Expo Router navigation tree and logical width classes. Quiz answer rows, question-number cells and review filters now visibly communicate focus and selection. The progress bar continues to use actual answered/total data.

Forms retain their native inputs, keyboard behavior and valid/invalid boundaries. The label and verification instructions are visible. Dialogs and sheets retain their focused dismiss and confirmation actions, reduced-motion behavior, constrained content and scrollable interiors. Lists retain named headings, divider rows and the virtualized review list. Shared notices, loading, empty, error and offline components provide state-specific copy and a clear recovery button when a recovery operation exists.

## Visual comparison and assessment

The Phase 2 release-web-export matrix repeated the 12 routes and 32 logical window dimensions. All 384 updated captures were inspected in the [final contact sheets](.expo/phase2-review/final-audit/). The [matrix](.expo/phase2-review/after-final/matrix.json) recorded zero unintended horizontal overflows. Compact review filters and short-window content intentionally scroll. Visual iteration corrected an over-heavy quiz option border and ensured the short landscape Home Start action is visible. Long Tamil question text, explanatory copy and large-text control labels wrap within their constraints.

Before-and-after comparisons use matching dimensions and fixture data.

- [Home, Practice, Grade and Quiz](.expo/phase2-review/comparison-learning.jpg)
- [Results, Review, Videos and About](.expo/phase2-review/comparison-feedback-media.jpg)
- [Sign-in, Support, Privacy and recovery](.expo/phase2-review/comparison-parent-account.jpg)
- [Short landscape Home, Quiz and sign-in](.expo/phase2-review/comparison-landscape.jpg)

After aligning the SDK dependencies, the complete [384-capture regression matrix](.expo/phase2-review/sdk-final/matrix.json) was repeated. Pixel comparisons found 375 exact matches with the previously reviewed Phase 2 matrix; the discrepant nine screenshots were visually inspected and showed no meaningful difference. [Regression comparison](.expo/phase2-review/sdk-regression-differences.jpg). [200% browser text captures for all twelve routes](.expo/phase2-review/text-200-sdk.jpg).

The final interaction evidence includes [selected missed-question filter](.expo/phase2-review/sdk-interactions/review-missed-active-320x568.png), [offline selected answer](.expo/phase2-review/sdk-interactions/quiz-offline-selected-390x844.png), [recording retry state](.expo/phase2-review/sdk-interactions/recordings-error-390x844.png), [OTP on an expanded window](.expo/phase2-review/sdk-interactions/otp-resize-1024x768.png) and [profile on a narrow phone window](.expo/phase2-review/sdk-interactions/profile-resize-320x568.png).

The visual quality and brand consistency assessment is favorable for the inspected browser layouts. Learning usability is supported by actual fixture interactions for answering, reviewing, resizing and local saving; observed sessions with students and parents remain pending. Accessibility evidence is limited to browser rendering, sampled contrast, selected keyboard interactions and text-enlargement simulation. The complete qualitative assessment and release conditions are in [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md).

