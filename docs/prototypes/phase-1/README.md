# Studyline desktop review

Open [Studyline.html](Studyline.html) in a desktop browser. The single standalone file includes all three designs. It works offline without a build, server, account or Studyline installation. Reloading resets the sample. Open [Screens.html](Screens.html) alongside the screenshots directory for the PNG archive.

| Key | Action |
| --- | --- |
| 1 · 2 · 3 | Switch to [Ultra Minimal](Studyline.html#ultra), [Minimal Noir](Studyline.html#noir) or [Minimal Companion](Studyline.html#companion) |
| G | Return to the comparison gallery with your edits and timer intact |
| Ctrl+K | Search pages, subjects, tasks and settings. Use arrows and Enter to choose |
| N | Open the task editor |
| R | Start on Today, pause or resume |
| F · M | Toggle Focus Mode or Mini Timer during a session |
| Esc | Close the dialog or leave a timer view without stopping the clock |

### Suggested walkthrough

1. Pick a direction. The sample opens on Tuesday 29 December 2026, with 2h 20m studied toward an eight-hour goal. The GATE CSE date is illustrative.
2. Select **Page replacement**. Switch directions, then start. Try a break, Mini Timer and Focus Mode. Finish, then choose whether to check off the task. Undo a check from the brief confirmation.
3. In Planner, select a date, copy the previous day's schedule or add notes. Choose **Agenda** to reveal all five views. In Progress, try marking a topic, recording a mock score or editing an interval under **Detailed analytics**.
4. Open Settings with the gear. Change text size or choose a portrait. Companion is the only direction that displays artwork during study.
5. Press **G** and open **Sample**. Select First launch, Empty day, Long names or a session state. Choosing a sample replaces the in-memory example. Switching designs alone preserves it.

### Scope

This is a design study. The countdown, stopwatch, breaks and study totals run in the browser. Focus fills the viewport. Mini represents a floating window within it. Advanced settings show proposed locations for features such as browser protection, backup and cloud groups. Native integrations, background timing, notifications, automatic recurrence, drag scheduling and full analytics are outside the simulation. No application profile, database, network API or browser storage is used.

[Design decisions and recommendation](../../DESIGN_SYSTEM.md#phase-1--minimal-desktop-exploration--december-2026) · [Gallery screenshot](screenshots/gallery.png)

### Rebuild and verify

With the repository dependencies installed, run `node docs/prototypes/phase-1/build.mjs` from the repository root. This writes only the standalone HTML. The build extracts static portraits from the existing local artwork and includes the bundled fonts, icon paths and license notices.

To repeat the checks, evaluate [verify.js](verify.js) in a disposable tab containing the gallery at each size below. It resets the sample and returns the viewport, count and any failures. Expect 156 checks and an empty errors list at each size. The script is separate from the deliverable.

| CSS viewport | Screen checks | Captured at this size |
| --- | --- | --- |
| 1440 × 900 | 156 passed | Gallery and main screen sets |
| 1366 × 768 | 156 passed | Today and active |
| 1280 × 800 | 156 passed | Today and active |
| 1024 × 768 | 156 passed | Today and active |
| 760 × 680 | 156 passed | Today and active |
| 720 × 550 | 156 passed | Today, active and both with long names and Large text |

The browser reported no subresource loads for the gallery. The checks also passed after stopping the temporary server with the document open. Separate keyboard checks covered navigation, session continuity, search and dialog focus return. On the default Today surfaces, primary button text measured 16.88:1, 6.24:1 and 9.50:1 in direction order. The lowest sampled task metadata contrast was 4.89:1. These spot checks do not establish WCAG conformance or predict comfort over a full study day.
