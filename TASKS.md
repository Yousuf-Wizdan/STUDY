# Studyline implementation status

## Windows taskbar logo

- Kept the [Study S artwork](docs/DESIGN_SYSTEM.md#app-icon--study-s). Generated native bitmap frames at 16–128 px and kept the 256 px PNG. Taskbar groups and new pins use the embedded icon and launch command of the installed app or the original portable launcher. Focus windows now receive these settings before they appear.
- Added regression coverage for installed, portable and development launches. The Windows checks inspect the small and large icons supplied by the running window and extracted by the shell, plus the relaunch properties.
- Passed the build, type checking, lint and 120 unit tests. The disposable Electron desktop workflow passed with software rendering after a screenshot timeout. Verified all ten embedded frames byte-for-byte in the Windows x64 app and portable launcher (store compression). Under Wine, `LoadImage` loaded all ICO sizes and `ExtractIconEx` returned the Study S colors from both executables. An in-process check of the Windows Electron window factory under Wine returned the expected 16 and 32 px icons via `WM_GETICON` before showing the window.
- **Pending** — confirm the taskbar button, pin and relaunch in Windows Explorer. Run `node tests/taskbar-icon.mjs` against the development build and with `STUDYLINE_E2E_EXE` pointing at the unpacked app. Run `scripts/smoke-portable.ps1` for the portable launcher. Wine crashed when showing the window on this Linux host. The GitHub connection lacks permission to add a Windows workflow.

## Current README gallery · Studyline 0.1.4

- Captured Today, Board, Day, the running timer and Progress from one clean build of `9d46c50` with a disposable Electron profile. The application code matches the latest release, `v0.1.4`.
- Build and 117 unit tests passed. Verified all five images against the new captures, checked local links and anchors, and confirmed the gallery fits at 1280 and 390 px. No gallery blockers.

## Single README screenshot · Studyline 0.1.4

- Replaced the gallery and separate logo in the [README](README.md) with one [Today capture](docs/screenshots/today.png) from a clean build of `7da8ca4`. The application code matches release `v0.1.4`. Used sample data in a disposable Electron profile on Linux.
- Verified exactly one image, all 18 links, and desktop and mobile layouts at 1280 and 390 px. Checked the download URLs against the latest GitHub release. Build, TypeScript, lint, all 117 unit tests and the Electron workflow passed. No documentation blockers.

## GitHub release · Studyline 0.1.4

- Published [Studyline 0.1.4](https://github.com/Yousuf-Wizdan/STUDY/releases/tag/v0.1.4) from `e9b8433` with the Windows x64 installer, portable build, companion 1.0.1, SHA-256 checksums and build details. Refreshed the [0.1.3 notes](https://github.com/Yousuf-Wizdan/STUDY/releases/tag/v0.1.3) and kept the original files and tag.
- Passed the production build, TypeScript, lint, 117 unit tests, the disposable Electron desktop and companion workflows, and Chromium Focus Guard integration. Verified matching Windows payloads, executable versions, icon resources, ZIP integrity and GitHub asset hashes.
- Both Windows builds are unsigned. Native Windows installation, launch and shell integration still need a Windows machine.

## README and screenshot refresh · December 2026

- Updated the [README](README.md) for Today, Planner, Progress, Focus Guard, Windows downloads, backups, shortcuts and development. Recorded the [screenshot conventions](docs/DESIGN_SYSTEM.md#readme-screenshots) and aligned the companion setup and permissions with the extension.
- Captured 14 PNGs at 2× from a clean build of `7c153dc` using disposable Electron and Chromium profiles with sample GATE CSE records. Verified the study timer, Mini timer, Focus Mode, extension pairing, blocked-site return to a local lecture fixture, and saving a session with **Continue later**.
- Passed `npm ci`, `npm run build`, and all 117 unit tests. The Chromium integration suite passed on retry after port 49723 became available. Checked the release assets, local links, images, and rendered README and companion guide at 1160 and 390 px. No documentation blockers. Native Windows installation and live YouTube playback were outside this check.

## Study S branding · December 2026

- Selected **B · Study S** from four designs. Applied the [Study S icon](docs/DESIGN_SYSTEM.md#app-icon--study-s) to the desktop, Mini Timer, Focus Mode window, Windows tray and taskbar, companion extension and README.
- Replaced the obsolete PowerShell artwork generator with `npm run icons`. A regression test compares the PNG and all ten 16–256 px ICO frames with the SVG.
- Passed TypeScript, lint, 117 unit tests, the production build, the disposable Electron desktop and companion workflows, and Chromium intervention checks. Inspected the desktop, Mini Timer, popup and intervention screenshots.
- Verified all ten icon frames byte-for-byte in the Windows x64 app, setup, uninstaller and portable executables, plus the external taskbar ICO. Local Wine failed to start during `npm run package:win`. Completed packaging from the unpacked app using Electron Builder’s `UninstallerReader` and store compression for this check. The repository packaging settings are unchanged.
- **Pending** — verify the installed tray, taskbar and existing pinned shortcuts in Windows Explorer. This Linux host cannot run the native Windows shell check.

## Minimal desktop exploration · Phase 1 · December 2026

- Built [three interactive directions and a comparison gallery](docs/prototypes/phase-1/Studyline.html) entirely under `docs/prototypes/phase-1/`. The standalone HTML embeds fonts, icons, existing companion artwork, styles and sample data. No production or database changes.
- Combined Today and timing, folded Calendar into Planner and moved exam preparation into Progress. Added first launch, custom subjects, quick entry, task selection and completion, session review, break, Focus Mode, Mini Timer, appearance, search and sample switching. Recorded [design decisions](docs/DESIGN_SYSTEM.md#phase-1--minimal-desktop-exploration--december-2026).
- Verified 156 screen checks per viewport at 1440 × 900, 1366 × 768, 1280 × 800, 1024 × 768, 760 × 680 and 720 × 550 in the T3 browser. All 936 passed on the loaded document with the local test server stopped. Tested long text, Large mode, empty days, primary action visibility, dialogs, task changes, timer transitions, all planner views, schedule copies, notes, scores and topic completion. Fixed the companion overlap, long-name Mini Timer button overflow and narrow Noir queue.
- Exercised keyboard switching, search, Enter, Escape, focus return and a running session across directions. Checked representative text contrast. Captured [116 PNGs including the gallery](docs/prototypes/phase-1/Screens.html) at 2×. The [review guide](docs/prototypes/phase-1/README.md) describes scope and repeatable checks.
- **Approved** — user selected Ultra Minimal for production. The prototype remained isolated from production code and data. Windows shell integration, assistive technology and long-session usability testing remain unverified.

## Ultra Minimal desktop and browser extension

- Applied the selected direction to the production desktop: Today owns the study timer and session summary, Planner opens on the agenda, and Progress groups overview, syllabus and mock tests. Preserved explicit task completion, Focus Mode, Mini Timer, search, settings and optional cloud access; personal workflows remain offline.
- Refreshed the browser extension popup, blocked-site settings, intervention, unlock flow and YouTube controls with the same restrained Manrope typography, compact hierarchy and neutral surfaces. Existing protection policies and browser permissions remain unchanged.
- Passed `npm run check`, `npm run lint`, all 116 unit tests and `npm run build`. The Electron desktop workflow passed, including timer transitions, restart recovery, persistence, restore and requested window-size checks. The companion integration passed pairing, popup controls, browser restart and crash recovery.
- Chromium extension checks passed for blocking, intervention and real tab reuse; YouTube cleanup passed in Chrome, and the unlock-flow test passed its five-minute expiry case. Updated the intervention harness to bundle its TypeScript tab adapter so the documented Node command runs with the project toolchain.
- **Pending** — native Windows verification and installed Edge checks; this worktree is running on Linux. No live cloud service was required or changed.

## Agent instructions cleanup

- Simplified `AGENTS.md` into concise repository-specific guidance. Removed the instruction to delegate agent work.

## Windows UI and timer themes

- Updated shared typography, controls, keyboard focus, empty states and compact layouts. Reorganized Settings, added a study-day time picker and save feedback, and separated destructive actions.
- Added five local timer themes and [five interactive layout prototypes](docs/prototypes/Timer.html). Preserved existing scene values and timer logic. The extension uses a fixed Peter Parker illustration.
- Passed build, type checking, lint, 116 unit tests, Electron workflows including restore and restart, and the Windows taskbar icon check.
- Captured all offline pages and Settings sections at 1280 × 850 and 760 × 680. Checked all five timer states per theme at both sizes, including reduced motion and an automatic Pomodoro break. Checked Light mode and Large text at 720 × 550. Fixed keyboard focus return and light-mode timer contrast.
- Pending before public distribution: confirm artwork rights. Signed-in cloud pages and the full paired-browser flow were outside this offline verification.

## Spider-Man palette selection

- Added five color-only directions in [Spider-Man-Colors.html](docs/prototypes/Spider-Man-Colors.html); preview marks do not alter app settings.
- Selected **Brooklyn Noir**. Applied near-black, charcoal and signal-red tokens to the app, timer, extension surfaces and app icons. Kept stored accent keys compatible and retained other saved accent choices.
- Passed TypeScript, lint, all 116 unit tests and the Electron workflow/persistence run. Verified the preview's selection state and 390/728 px layouts, and the offline layout/color prototype inspectors. Refreshed the companion and Settings screenshots.

## YouTube playlist evidence refresh · Windows verification

- Fixed the production content script retaining the first worker message in guard callbacks. Playlist membership and temporary overrides now use the latest worker snapshot.
- Added a disposable Chromium regression using the production content bundle. Fresh playlist evidence allows a lecture after same-document navigation; removing the evidence blocks it again. The regression failed before the fix and passed afterward.
- Passed `npm run check`, `npm run lint`, `npm test` (116 tests), `npm run build`, and `node extension/youtube-policy/browser.mjs` with local Chromium on Windows.
- Existing limitation remains: open the approved playlist to collect its loaded rows. Live YouTube markup and signed-in playback were not verified in this fix.
- Broader `tests/integration-browser.mjs` run could not start because `127.0.0.1:49723` was already occupied (`EADDRINUSE`). The production content-script regression passed independently.

## Focus Guard · Phase 1 integration · Linux verification

- Merged the six independent feature branches (#3–#8) into `integration/phase-1-focus-guard` from `origin/main`. Resolved only documentation insertion conflicts; each feature's own directory and independent fixtures stayed intact.
- One authoritative `FocusState` now drives all six modules. `extension/core/runtime.ts` owns the domain guard, course membership, unlock controller, intervention routing and approved-resource tracking. The worker registers every module; the YouTube content script mounts cleanup and the document guard; the packaged intervention page mounts the return view.
- Connected persisted settings: blocked domains, video and playlist approvals, protection level, Study Mode and six clean-view preferences are saved through the existing desktop command and projected to browsers without changing the shared `FocusState` shape. Deep Focus emergency exit is an authenticated, session-scoped desktop acknowledgement and cannot bypass a level check.
- Prevented duplicate enforcement: Feature 2 owns domain redirects; Feature 4 owns YouTube decisions with trusted playlist evidence; overrides are checked before every block; a copied playlist parameter or Shorts/live/feed URL cannot bypass policy. Disconnect, pause, break, finish, session change, tab close and worker wake all release rules and state.
- Verification on this Linux host: `npm run check`, `npm run lint`, `npm test` (116 tests, including 5 new runtime integration cases), `npm run build` and a real Chromium run of the built extension (`npm run test:integration`) passed. The browser run paired over the real WebSocket protocol and covered Study Mode, context switches, Kick, unapproved and forged-playlist YouTube URLs, Shorts, Strict countdown, pause and resume. Screenshots are in `artifacts/screens/focus-guard-*.png`.
- Independent feature browser harnesses passed after integration: blocking (navigation, redirects, PDFs, temporary access, worker restart, cleanup), YouTube policy (playback, evidence, overrides, persistence), YouTube cleanup (50 paired mounts, 1,000 items), unlock (real 30-second wait) and intervention (states, keyboard, layouts, 100 remounts, real tab reuse).
- Pending on a Windows desktop: the Electron workflow and native focus suite need an X display and `powershell.exe`, unavailable here. Branded Chrome and Edge installs, managed profiles, live signed-in lecture playback, Windows app-limit interaction, sustained idle/performance sampling and physical multi-tab window focus remain untested. These are listed in `docs/KNOWN_LIMITATIONS.md`.

## Focus Guard feature 2 · Session-aware website blocking

- Implemented [domain policy, settings and MV3 enforcement](extension/blocking/README.md) in isolation. The guard redirects top-level destinations, silences existing distracting tabs and keeps intervention destinations in browser session memory. Local settings preserve an empty list. YouTube is outside the defaults.
- Independent checks passed on Windows. Project check, lint, build and 41 tests passed, including 21 domain and persistence tests. Feature TypeScript and ESLint passed separately. The build retained the renderer chunk size warning.
- The disposable Chromium 160 extension used a local HTTPS server and a test intervention. Verified direct navigation, history, links, new tabs, redirects, audio, lookalikes, embedded content, PDFs, list edits, settings retry, pause, breaks, disable, resume, temporary access, worker restart and rule failure recovery. Cleanup removed the guard's listeners, alarm, contexts and rules while preserving an unrelated rule.
- Disposable Electron desktop tests passed on rerun after missing a transient Mochi celebration. The focus suite passed with `--skip-foreground`, including allowed-site navigation, recovery and a real Pomodoro break. Native foreground minimization was outside this check.
- Pending before merge: Feature 1 registration and desktop state delivery, Feature 5 approval and Feature 6 intervention. Verify the combined build in Chrome and Edge, including real address-bar navigation and policy precedence. See [integration instructions and test commands](extension/blocking/README.md).

## Quick study blocks · Windows

- Today and Planner share the compact editor. The selected day and time slot carry through. Seven secondary fields sit under **More details**. Basic edits retain the saved details.
- Before, all 12 fields appeared and Save was below the fold at 1536 × 816 and 1100 × 651. After, five fields appear and Save is visible at both sizes and at 720 × 550.
- Type checking, lint, build and the unit suite passed. Disposable Electron profiles passed creation and editing in both views, saved detail comparisons, late slots, collapsed edits and restart checks. One software-rendering run missed the transient celebration. Both normal rendering and the software rerun passed.
- No pending work or blockers for this form.

## Optional app limits · Windows

- Implemented per-interval opt-in from Focus Mode and Settings → Distractions. The local database remembers lists separately from synced settings. Only the live main process can authorize a foreground minimization. The helper checks the handle and owner again before acting and exits on pipe closure.
- The timer still owns study time. App limits temporarily replace the existing monitoring policy. Pause, interruption, break, finish, subject switch and emergency exit release the helper and close the isolated site window. Recovery starts with limits off. Only the main and mini windows receive snapshots.
- Windows exposes a [foreground window handle](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getforegroundwindow) and [asynchronous minimization](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-showwindowasync). Browser [tab URLs need browser access](https://developer.chrome.com/docs/extensions/reference/api/tabs). Studyline uses [Electron request cancellation](https://www.electronjs.org/docs/latest/api/web-request) and navigation checks for exact HTTPS origins in its own sandbox. No persistent Windows or external browser policy changes.
- Baseline 19 unit tests passed. Afterward 20 passed, along with type checking, lint, build and the offline Electron workflow. Disposable Windows checks observed the same unlisted executable stay active before opt-in, minimize during study and stay active after exit, finish or main-process termination. The listed executable stayed active. Verified helper exit, interrupted recovery, pause, a real automatic Pomodoro break, allowed HTTPS navigation and denied off-origin links, redirects, popups and frames.
- Run `npm run build` then `node tests/focus.mjs` on an idle Windows desktop with the .NET Framework C# compiler and Git for Windows OpenSSL, or set `OPENSSL` to its executable. Windows sometimes withheld foreground focus during repeats. The native checks passed separately from the corrected break check. Use `--skip-foreground` to isolate site and lifecycle checks on a busy desktop.
- Remaining limits include elevated or non-minimizable windows and unrestricted tabs in allowed external browsers. Built unsigned Windows x64 setup 0.1.3 in artifacts/Focus. Archive integrity passed. Verified the offline timer and focus dialog in the packaged app with a disposable profile. Installation and managed Windows environments remain untested.

## Focus Guard 1 · Companion and desktop bridge

- Implemented opt-in browser settings, local pairing, encrypted session updates, a Manifest V3 worker, the Volt popup and a temporary connected-browser exception for Windows app limits. See [setup, privacy and registration](docs/COMPANION.md).
- Independently verified with disposable Electron and Chromium profiles. TypeScript, lint, 26 unit tests and the production build passed. Vite reported a large renderer chunk. The offline desktop workflow passed. The companion test covered invalid origins and proofs, malformed input, popup pairing, restoring the tray window, linked tasks, stopwatch and timed sessions, pause, resume, finish and a real Pomodoro break.
- Browser and extension restarts, forced worker termination, desktop crash and automatic reconnection passed. Manual disable invalidated the old key. Forgetting the desktop removed the browser key and retry alarm. Unit tests verified expiry, revision ordering, app exceptions and policy dispatch with test callbacks.
- A separate local socket check passed three listener restarts and rejection of an unsupported authenticated command. The standalone extension registers no page observers. The desktop clears its heartbeat when the last paired socket closes.
- Windows sometimes withheld foreground focus, and the original guard test also hit its shutdown timeout. A disposable copy with activation retries and a longer shutdown timeout observed the listed probe remain active, the unlisted probe minimize, release on exit and finish, allowed-site isolation, crash recovery and the guard turning off at the automatic break. Windows withheld focus for the last post-break probe. That foreground observation remains inconclusive. The same disposable copy passed all lifecycle and site checks with `--skip-foreground`.
- Integration remains pending for Features 2 through 6. The standalone extension has no site permissions and cannot block pages. Chrome and Edge store builds, managed profiles and end-to-end enforcement remain unverified.

## Focus Guard feature 3 · YouTube Study Mode

- Implemented reversible desktop YouTube cleanup, six local preferences and an optional return-to-lecture action. [Feature 1 integration and test commands](extension/youtube-clean/README.md).
- Independent checks passed in disposable Chrome and Edge profiles. Each browser hid and restored 1,000 inserted items across 50 pairs of mounts with no mutation observers, timers or net new window or document listeners. Fixtures covered isolated script execution, navigation, playback, fullscreen, settings, session transitions, callback failure and cleanup.
- Incognito public YouTube checks covered playback, captions, transcript text, a playlist transition, theater mode, the homepage and restoration. [Before](extension/youtube-clean/screenshots/before.png) and [after](extension/youtube-clean/screenshots/after.png) show the same lecture frame. YouTube can change its selectors.
- Type checking and lint passed for the app and separately for the module. All 20 unit tests, the app build, disposable Electron workflows and focus checks with `--skip-foreground` passed. Foreground minimization was outside this check.
- Pending Feature 1 registration, local settings and return action wiring, then installed Chrome and Edge tests with the desktop bridge, policy and disconnect handling. Keep the PR in draft until integration passes.

## Patch with Volt · Windows build

- Implemented Patch tabs, charcoal and lime Volt, revised Mochi art and Windows icon, goal and checklist panels, timer, focus, mini and shared styling. Light, OLED, System and the alternate scene options remain available. Existing accent preference keys map to the new non-blue swatches.
- Planner opens on Board. Day, Week, Month, daily notes and the ten-minute editor remain available. Up next follows the selected date in memory and resets on relaunch. Starting a block retains its subject and task link.
- TypeScript, lint, 19 unit tests and source Electron workflows passed with a disposable profile. Fixed narrow navigation and active task hover contrast after screenshot inspection. Rechecked linked task selection, completion, interruption recovery, backup, restore and relaunch.

- Packaged the unsigned x64 portable preview under `artifacts/Patch` without replacing the installed app or existing release. Unpacked Electron workflows passed, including offline width checks at 720, 800, 950, 1200 and 1450 px. The portable launcher created a healthy disposable SQLite database. Screen-reader use, physical display scaling and live Supabase remain unverified.

## Prototype history

- Patch is selected. The first color round was declined. No blue shades. Replaced all five options and recolored the preview artwork and controls. [Compare five palettes](docs/prototypes/Patch.html) on the same three screens. Volt was selected.
- Offline Chrome passed all 15 second-round combinations with grayscale text smoothing for screenshot inspection. Checked default visible text against solid backgrounds at 4.5:1, reviewed screenshots and verified that switching colors keeps a running timer. Native Windows and assistive technology testing remain pending.

- Built [five offline prototypes](docs/prototypes/Studyline.html) for Today, Study timer and Planner. [Design notes](docs/DESIGN_SYSTEM.md#desktop-prototypes-for-review--december-2026) cover the remaining screens.
- Passed `node docs/prototypes/inspect.mjs` in a disposable offline Chrome profile. Captured 15 views and checked timer controls, focus, notes, mini preview, task edits, completion, search, keyboard switching and horizontal overflow at 420, 640, 768, 960, 1120 and 1440 CSS pixels. Inspected desktop screenshots and revised the planner layouts.
- Real data, full timer cycles and a complete accessibility audit remain unverified for these concepts.

## Previous release · Mochi desktop 0.1.2

- Added three selectable local timer scenes with backward-compatible settings. The theme selects moonlight or meadow until the user chooses an illustration. An explicit scene keeps its text colors when the app theme changes.
- Replaced the navy desktop chrome with warm charcoal Dark and vanilla paper Light across all views. Added a default Mochi accent and visible Settings swatches while preserving saved Teal, Blue, Violet, OLED, and System options.
- Replaced rounded UI boxes with square edges across scenes, panels, navigation, controls, forms, dialogs, planner, charts, mini, and focus. Today secondary sections use dividers instead of cards.
- The timer scene now shows the subject its idle Start button will start. First use opens the subject editor from the scene. Mochi has static expressions for timer states and a brief completion reaction.
- Today now shows goal progress before the first star, time remaining, scheduled subject markers, and the active task. Planner shares the subject markers.
- 0.1.2 TypeScript, ESLint, 19 unit tests, source Electron workflow, and unpacked Electron workflow passed with disposable profiles. Scene selection, settings persistence, pre-star goal progress, all three scene foreground colors across Dark and Light, single-row stars at five window widths, square computed radii, timer, planner, mini, focus, backup, and relaunch are covered. Dark, Light, moonlit, meadow, nook, and planner screenshots were inspected in `artifacts/screens`.
- Representative palette contrast ratios were computed from the final color tokens: Dark body 15.05:1, Light body 10.18:1, Light muted 5.61:1, unearned stars on sage 4.27:1. This is representative QA, not a full WCAG audit.
- The final 0.1.2 installer and portable package built successfully. The portable launcher created a healthy SQLite database in a disposable profile; the earlier timeout did not reproduce.
- Replaced the placeholder `icon.png`/`icon.ico` with an original multi-resolution Mochi study icon (`resources/icon.svg`, `resources/icon.png`, `resources/icon.ico` at 16–256 px) and switched `package.json` from `signAndEditExecutable: false` to `signExecutable: false` with explicit `Studyline` `productName` and NSIS branding so `Studyline.exe`, the NSIS installer, and the portable binary embed the `Studyline` metadata and icon instead of Electron defaults. Re-verified `check`, `lint`, 19 unit tests, unpacked Electron E2E, portable smoke test, PE version metadata, and extracted icons.

- Implemented the chosen Mochi direction in Today and Study Timer with one shared timer scene. It reads the existing live `Snapshot` and uses the original actions, presets, subject switching, notes, recovery, and session editing.
- Today shows real daily goal stars, streak, checkable scheduled tasks, task editing and direct starts. Quick Add subject, GATE setup, and task creation remain available. The planner has a clickable weekday strip and journal-style notes. Dark remains the default, with cream Light, OLED, System, and a titlebar theme shortcut.
- Electron workflow passed with a disposable profile, including theme switching, Today task editing/completion, hidden-tasks section toggle, 720/800/1101/1450 px scene layout checks, timer, planner, mini, focus, recovery, backup, and persistence. TypeScript, lint, and 18 unit tests (including `dailyGoalProgress` edge cases) passed. Light, Dark, timer, and 800 px screenshots were inspected.
- Windows installer and portable packaging passed for 0.1.1. The unpacked app passed the full Electron workflow, and the portable executable launched with a disposable profile and passed SQLite integrity. The Nunito OFL notice is included in the packaged app.

## Visual exploration archive

- Built [five interactive desktop concepts](docs/designs/Studyline.html) with isolated, disposable sample state. The Electron release and user profile are unchanged.
- Chrome checks passed for timer pause and resume, switching away and back, focus mode, task completion, progress panels and comparison sizing at 380, 728 and 1200 pixels.
- Mochi was selected for integration into the desktop app. The gallery remains unchanged.

## Release verification

- TypeScript, ESLint, and 13 automated tests passed on Windows 11. The tests cover long-running monotonic timing, pause/resume, subject switches, interruption recovery, Pomodoro breaks, study-day boundaries, storage, task and topic validation, and Supabase row-level policies.
- The Electron workflow passed from source, from the unpacked package, and from a disposable installation of the NSIS installer. It covered subject creation, timed sessions, tray hiding, simulated suspend and resume, shortcut registration, planner, floating timer, focus mode, syllabus, backup, and relaunch. The unpacked release also passed JSON restoration.
- Two Astra 6.3 Medium sessions supplied the initial design and final screenshot critique. Codex implemented the design and subsequent changes.

- The portable executable launched and created a SQLite profile that passed its integrity check.
- Three runs of the unpacked release reached the Today heading in 493–556 ms, with a 539 ms median. Summed process working sets were 382–387 MiB. Five-second idle windows used 0.32%, 9.14%, and 0.75% of one logical CPU, so this short sample does not establish sustained idle CPU use. The Windows test host exposed 12 logical CPUs. Each run used an empty disposable profile with the Today screen visible. See `artifacts/performance.json`.

## Implemented

- Offline subject timing, corrections, stopwatch, countdown, Pomodoro, recovery, and study-day settings.
- Windows mini timer, full-screen focus, tray controls, and configurable global shortcuts.
- Daily 10-minute planner, weekly planner, calendar, recurrence, deadlines, checklists, task-linked timing, and scheduled notifications.
- Dashboard, date-range analytics with exports, historical intervals, annual heatmap, and exam preparation with GATE subjects, topics, revisions, and mock scores.
- SQLite migrations, JSON and SQLite backup/restore, CSV exports, ICS import/export, and local foreground application monitoring.
- Optional Supabase sign-in, groups, live activity, chat, group rankings, sharing controls, and explicit personal cloud backup.

## Pending checks and scope

- Investigate the idle CPU variation if longer samples reproduce it.
- Validate a live Supabase project and physical Windows sleep, Windows login startup, multi-monitor positioning, and global keystroke delivery.
- See [known limitations](docs/KNOWN_LIMITATIONS.md) for features outside the release.

## Focus Guard · Feature 4 · YouTube lecture and course allowlisting

- Implemented the document policy, course row collector, session cache, playback guard, override and intervention hooks and local React settings in [youtube-policy](extension/youtube-policy/README.md). No registration, shared types, manifests or desktop changes.
- Passed npm run check, npm run lint, npm test (58 tests), npm run build, separate feature TypeScript and ESLint checks, and the disposable Linux Electron desktop workflow. The Windows focus suite stopped at missing powershell.exe on Linux.
- Offline Chromium fixtures passed actual canvas media playback for first, next and previous lectures, denial of a copied playlist parameter and a new tab, history changes, 1,000 rows, removal, live detection, overrides, pause, break, end, reactivation, disposal, local editing, persistence and write failure. [Settings screenshot](extension/youtube-policy/settings.png).
- Live incognito checks with the feature bundle read 74 rows from MIT Linear Algebra and 12 from Essence of Calculus. MIT rows 3 and 4 and calculus rows 1 and 2 received allow decisions. YouTube required sign-in for those lectures, so live lecture playback remains unverified. An unrelated live-site video with MIT's list ID paused after mounting the guard. Ending protection allowed playback time to advance.
- Pending Feature 1 wiring, Feature 5 and 6 integration, installed Chrome and Edge on Windows, live lecture playback and mobile layouts. Only loaded rows count. Membership changes require a refreshed snapshot and live or Short detection depends on available signals. Keep the PR in draft until integration passes.

## Focus Guard · Feature 5 intentional unlock

- Implemented Gentle, Strict by default and Deep Focus, an embeddable panel, session and tab scoped exceptions, video matching, deadline reconciliation and a confirmed emergency exit. [Integration guide](extension/unlock/README.md) covers Features 1, 2, 4 and 6.
- Independent checks passed on Linux. Project check, lint, build and 37 tests passed, including 17 unlock cases. Feature-local TypeScript and ESLint passed. Disposable Electron workflows and persistence passed on a virtual display.
- Offline Chromium passed the real 30-second wait across reload and remount, five-minute expiry, reason validation, emergency confirmation, cancellation, narrow layout and cleanup. A host callback paused local video at session expiry. Four screenshots are under extension/unlock/screens.
- Pending integration with the MV3 worker, browser alarms, desktop acknowledgement, real blocking and intervention navigation in Chrome and Edge. The standalone harness substitutes storage and callbacks. Windows focus checks require powershell.exe, unavailable on this Linux host.
## Focus Guard · Feature 6 · Return to study

- Implemented the offline intervention, session-local saved links, approved-tab return adapter and Feature 5 dialog views. [Feature 1 integration and test instructions](extension/intervention/README.md) cover the local ports and asset handling.
- Independent Linux checks passed for project check, lint, 29 tests, build, feature-specific TypeScript and ESLint, and the disposable Electron desktop workflow. Offline Chromium passed all five reasons, session and failure states, keyboard and reduced motion, high DPI, 100 remounts and a real two-tab playback preservation check. Inspected 1920×1080, 1366×768, 1024×768, 800×600 and 390×844 screenshots.
- Pending integration with the MV3 bootstrap, live desktop state and focus action, blocking and approval policies, and unlock controller. Browser APIs and controller events used harness adapters. Windows foreground enforcement, installed Chrome and Edge, and actual desktop window focus remain unverified.

## Windows taskbar icon · initial integration

- Set the Windows taskbar AppUserModelID and ICO path through `BrowserWindow.setAppDetails`. The original integration used a PNG for the tray until the Study S update.
- Desktop builds copy the ICO. Packaged builds include a separate `resources/icon.ico` so Windows can read it outside `app.asar`.
- Added `node tests/taskbar-icon.mjs`, a Windows native property-store check using a disposable profile. Set `STUDYLINE_E2E_EXE` to test an unpacked executable after `npx electron-builder --win --x64 --dir`.
- Regression evidence: the previous committed main process failed with `Unexpected taskbar AppUserModelID:`. The corrected source and packaged executable both reported `PASS Windows taskbar AppUserModelID and readable ICO`.
- Passed build, TypeScript, ESLint, all 116 unit tests, Windows unpacked packaging, and the packaged Electron desktop workflow and persistence checks.
- Existing pinned shortcuts and Explorer icon caches were not exercised. Installer upgrade behavior remains unverified.
