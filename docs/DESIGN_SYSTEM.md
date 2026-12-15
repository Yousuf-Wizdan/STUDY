# Studyline design system

Studyline helps GATE CSE students decide what to study next and see where their day went. Every personal workflow works offline without an account. The desktop keeps the clock visible beside the work.

## Mochi identity · 0.1.2

Dark now uses warm charcoal canvas `#211e22`, panel `#2d292e`, warm ivory ink, and apricot `#ffb27e` Mochi accent. Light uses vanilla paper `#fff8ed`, deep teal ink and default accent, peach selection, and mint details. These tokens drive every standard page, planner, charts, forms, shell, mini timer, and native Windows title bar overlay. OLED keeps a true black canvas. System follows the Windows appearance. The existing Teal, Blue, and Violet accents remain selectable; new profiles default to Mochi, and existing saved choices remain intact. Settings shows the accent palette as swatches.

All box-shaped UI has square corners: scene frame, panels, navigation selection, goal, task rows, buttons, inputs, dialogs, mini timer, charts, and tooltips. Use thin dividers and open sections on Today instead of extra raised cards. Keep the illustration's organic shapes, status dots, star rewards, and circular color swatches.

## Scene readability

Give each illustration its own text and control colors. Switching the surrounding app theme must leave the digits legible. Keep strong lines and changes in brightness away from the middle of the timer. In the campsite, the constellations sit to either side of the digits. In the nook, a single misty window pane sits behind the timer. Goal stars share one row and resize to the available space.

## Interface references

- [Fluent 2 layout](https://fluent2.microsoft.design/layout): align content to a 4 px spacing base, use whitespace and thin dividers, and let the timer dominate.
- [Fluent 2 buttons](https://fluent2.microsoft.design/components/web/react/core/button/usage): reserve the strongest action style for Start, Pause, and Resume. Label icon-only controls with accessible names and tooltips where useful.
- [Windows color](https://learn.microsoft.com/en-us/windows/apps/design/style/color): apply accent to meaningful actions and active states, with subject colors used as stable identifiers.
- [Nielsen Norman Group usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): make the timed subject and paused or break state visible, respond immediately to completion, and keep task completion reversible.
- [Windows motion](https://learn.microsoft.com/en-us/windows/apps/design/motion/): keep reactions brief and triggered by input; respect reduced motion.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): target 4.5:1 for normal text, 3:1 for large text and essential nontext cues, visible keyboard focus, and at least 24×24 CSS px targets or sufficient spacing. Representative theme checks are part of release QA; this is not a certification claim.

The timer scene has three local vector settings. Moonlit campsite is the Dark, OLED, and dark System default. Sunny meadow is the Light and light System default. Rainy study nook is an explicit third choice. A scene selection persists in local settings and overrides theme defaults. The scene picker lives in the scene's upper left corner, has labeled previews, and stays out of focus mode. Timer, subject, task, and controls occupy quiet space above Mochi. The cat has static idle, studying, paused, break, and completion expressions. Reduced motion has no continuous animation.

The idle scene shows the exact subject that Start will use. Selecting another subject before starting changes the pending selection without starting a session. Starting a linked task still carries its real subject and task. Today shows daily goal stars plus a continuous track and time remaining before the first star. Task rows carry subject color and scheduled time. Completing a task gives a brief local reaction without blocking work. Planner uses the same subject markers; high priority blocks get a diamond. All settings and artwork remain local.

Mochi is the chosen desktop direction. Use the original cat mark in the shell and the local original cat and landscape SVG artwork in the shared Today and Study Timer scene. Use the bundled Nunito font and keep the gallery as a design record. The timer scene always reads the authoritative `Snapshot` and uses the existing timer actions and subject picker. Today owns the adjacent daily goal stars and scheduled tasks. Stars scale up to 12 (`ceil(goalMinutes / 60)`, capped at 12) and fill by equal fractions of the configured daily goal so non-hour and 13–24h goals complete at the exact target; no goal displays a clear setting prompt.

Dark opens by default with a moonlit blue scene and warm charcoal desktop surfaces. The sun shortcut switches to the exact cream Light palette; the moon returns to Dark. OLED keeps true black, and System follows Windows. Light uses vanilla `#fff8ed`, ink `#244341`, a teal `#286f65` primary action, and meadow greens from the SVG. Dark uses `#211e22` canvas, `#2d292e` surfaces, and a blue scene sky independent of the shell. Controls and scene frames have square corners and a clear thin outline. The face, timer, task, and action must remain readable at 720 px window width and 200% zoom.

Planner uses a clickable seven day strip and a paper-like daily note. Focus uses a quiet twilight gradient, except OLED which stays black. Mini, dialogs, and secondary pages share the same font and palette. Keep all metrics grounded in stored sessions and the live timer. An empty day shows actions to add a subject or schedule a task. Keep the optional cloud path separate from local study flows.

## Earlier release identity

Draw two parallel horizontal rules on a 24 px square. Outline the upper rule and fill the lower one up to a vertical cursor. Repeat this planned and actual pair in Today, Planner, and Analytics. Set the wordmark in Segoe UI Variable Display Semibold. Use original artwork throughout. The [YPT site](https://www.yeolpumta.com/) and [store screenshots](https://play.google.com/store/apps/details?id=com.pallo.passiontimerscoped) inform the workflows only.

## Theme tokens

Use CSS custom properties on every window. Dark is the initial theme. System follows Windows when selected. This table shows the Mochi accent; Teal, Blue, and Violet are explicit alternatives.

| Token | Light | Dark | OLED |
| --- | --- | --- | --- |
| `--canvas` | #FFF8ED | #211E22 | #000000 |
| `--surface` | #FFFDF7 | #2D292E | #111012 |
| `--hover` | #FBE8DA | #413439 | #242024 |
| `--divider` | #C6ADA0 | #6E5C5D | #62595C |
| `--ink` | #244341 | #FFF3E2 | #FFF4E5 |
| `--muted` | #526960 | #D8C7BA | #D0C3BA |
| `--accent` | #286F65 | #FFB27E | #FFB27E |
| `--on-accent` | #FFF9E9 | #352522 | #352522 |
| `--warning` | #895000 | #F6C16E | #F6C16E |
| `--danger` | #AC263E | #FF96A5 | #FF96A5 |

Reserve accent for primary actions, focus, and selection. Offer blue and violet alternatives with matching foregrounds. Keep subject colors stable across themes and independent of accent. Pair each swatch with a name or code. Use ink for labels and muted for control outlines. Dividers separate rows only.

## Type and layout

Use bundled Nunito with Segoe UI fallback. Set the body at 15 px with medium weight; reserve heavy weight for headings, navigation, and primary actions. Use tabular numerals for clocks. Keep long names truncated in compact rows and readable in editors.

Use logical pixels. Space elements by 4, 8, 12, 16, 24, or 32. Use square control and panel corners. Limit shadows to overlays. Use 16 px outline icons in 36 px buttons. Avoid gradients, nested cards, decorative gauges, and animated digits.

- At 1200 px and wider, use a 40 px title bar, 216 px navigation column, 32 px page padding, and 24 px gutters. Cap content at 1440 px. Give the inspector 320 px.
- At 900 to 1199 px, collapse navigation to a 64 px rail with named buttons. Use 20 px padding and a dismissible inspector.
- Below 900 px, use a navigation drawer, 16 px padding, and one column. Stack secondary lists below the main view. Keep both planner lanes visible. Allow local grid scrolling at high zoom.
- Preserve native caption controls and snap behavior. Only blank title space drags. Keep the 56 px session bar below the title bar while content scrolls.

## Shared controls and states

The session bar, subject rows, tray, and mini timer show the same session. Keep the primary button in place during transitions.

| State | Display and action |
| --- | --- |
| First use | Offer **Choose GATE subjects** and **Add subject**. Leave history empty. |
| Idle | Show the last subject and **Start**. Open the subject picker if none exists. |
| Running | Show subject, task, elapsed time, **Pause**, **Switch**, and **Finish**. |
| Paused | Freeze elapsed time. Show **Paused**, **Resume**, and **Finish**. Exclude the gap. |
| Interrupted | Show the last confirmed time and uncertain interval after sleep, crash, or inactivity. Offer **Exclude gap**, **Keep gap**, and **Edit end**. Exclude unresolved time from totals. |
| Save failed | Keep the edit visible. Show **Retry** beside the error. Never claim a successful save. |

Each 48 px subject row has a play button, code, name, and daily total. Play on another row ends the previous interval and starts the new one at the same instant. Show a brief switch notice with **Undo** to restore the previous selection and correct attribution. Keep task completion separate from finishing a session.

## Views in navigation order

- **Today** leads with the date, studied time against the daily goal, and paired time rules. Put pinned subject rows beside the next block and task list. If the day is empty, offer **Plan a block**. Starting requires no plan.
- **Timer** centers elapsed time above session controls. Show the linked task, subject picker, and today's intervals below. Open an interval to correct its bounds and preview the change in totals.
- **Planner** places date controls over a shared time axis. Give each ten minutes 24 px vertically. Label hours and mark now. Drag or enter times to create outlined planned blocks. Snap plan edits to ten minutes. Draw solid actual intervals at exact times. Selecting a short interval opens its full details. **Start task** carries the subject and task into the timer. Preserve the plan when work runs late.
- **Calendar** shows a month with daily totals and paired rules. Select a date to inspect its sessions and open that day in Planner. Distinguish future dates from recorded zeroes.
- **Analytics** starts with date range and subject filters. Follow with planned and actual totals, daily bars, subject breakdown, and source intervals. Sum elapsed seconds before rounding. Split intervals at local day boundaries. Exclude breaks and duplicate time. Label manual corrections. Show an absent goal as **No goal**. Let actual time exceed the goal.
- **Syllabus** groups topics by subject. Show completed counts, revision dates, and filters for unfinished or due topics. A topic opens its tasks, study history, and **Start**. Only explicit completion changes coverage.
- **Groups** and **Rankings** stay hidden until enabled. Show membership and sharing choices before joining. Rank consenting members within the selected group and period. Label the last update offline. Keep personal records independent of group availability.
- **Settings** anchors navigation at the bottom. Group appearance, goals, subjects, shortcuts, idle recovery, tray behavior, privacy, and local backup controls. Preview theme changes immediately.

## Focus and keyboard

Full-screen focus shows the subject, task, and a clock sized between 80 and 180 px. Reveal controls on pointer movement or keyboard focus. Escape exits without pausing. The frameless 304 by 80 px mini timer has a drag grip, subject picker, elapsed time, pause or resume, and restore. Offer always-on-top. Restore within the current display bounds. Closing the mini timer leaves timing intact.

The tray menu shows current status, recent subjects, pause or resume, restore, and quit. Explain active timing before quit. Offer configurable global Ctrl+Alt+Space for pause or resume and Ctrl+Alt+S for subject search. Report shortcut conflicts inline.

Ctrl+K opens a 560 px command search with recent actions, subjects, tasks, and pages. Match codes such as DBMS. Show the verb on every result. Arrows select, Enter executes, and Escape restores focus. Support arrow navigation and Enter editing in the planner.

Use a 2 px focus ring with 2 px offset. Support Windows forced colors, reduced motion, and 200% zoom. Maintain 4.5:1 text contrast and 3:1 control contrast. Provide chart tables and keyboard alternatives to dragging. Announce timer state changes once. Keep per-second updates silent.

## Windows release adjustments

The app opens in Dark by user request. System theme remains available. A Windows renderer crash with native date fields led to explicit ISO date and 24-hour time entry with adjacent date navigation.

The final review set the planner scale to 90 pixels per hour, added a current-time line, and kept planned blocks outlined with a light fill. The Study Timer view uses its primary controls in place of the session strip. Today has direct task starts and a single planned marker on the goal track. Focus shows paused status and dims secondary controls during a running interval. The floating window is 304 by 92 logical pixels in its compact state. The Analytics bar chart has a legend, duration labels, and a visible marker for small nonzero actual values.

## Desktop concepts awaiting selection

Open the [interactive comparison](designs/Studyline.html) offline. Each concept shows the same sample study day. The gallery shares temporary state across designs and resets when reloaded. The installed app still uses the release design.

| Concept | Primary interaction | Visual direction |
| --- | --- | --- |
| [Drift](designs/Drift.png) | Stay with one task and switch subjects from the dock | Original lakeside sunset, peach controls, Manrope |
| [Folio](designs/Folio.png) | Read the daily agenda beside the current session | Illustrated citrus branch, ivory paper, forest green, Fraunces |
| [Tempo](designs/Tempo.png) | Start a session and select subjects with F1–F4 | Graphite studio controls, orange dial, JetBrains Mono |
| [Mochi](designs/Mochi.png) | Check off tasks and earn an hourly star | Original study cat, blue sky, butter yellow, rounded lettering |
| [Summit](designs/Summit.png) | Compare each subject with its daily goal | Monochrome [mountain photograph](https://images.unsplash.com/photo-1454496522488-7a8e488e8606), cobalt marks, white ledger |

Rebuild with `node docs/designs/build.mjs`. Run `node docs/designs/inspect.mjs` with Chrome installed to exercise each concept and refresh the screenshots. The HTML embeds artwork, fonts, Lucide icons and license notices.
