# Studyline design system

## App icon · Study S

<img src="../resources/icon.svg" alt="Study S" width="64" height="64">

The selected mark is an ink S (`#191A1D`) and a paper dot (`#FFFAF0`) on an orange tile (`#FF803C`). Keep the rounded corners transparent and the colors fixed across themes and accent preferences. The broad stroke and separate dot keep the letter legible at 16 px. Place the Studyline name beside the icon where space permits.

Use [the SVG](../resources/icon.svg) as the source for the desktop and companion. After changing it, run `npm run icons` and commit both generated files. Windows uses the same multi-size ICO for the system tray, taskbar and packaged executables. Keep the 16–128 px frames as 32-bit Windows bitmaps with transparency masks. Only the 256 px frame uses PNG compression. The standalone PNG supplies the other desktop platforms and extension icon.

The running window uses the ICO. For taskbar groups and pins, use the icon embedded in the installed executable or the original portable launcher. The portable copy under the temporary extraction folder disappears when the app closes. Set these properties before showing the window.

## README screenshots

Lead with [Today](screenshots/today.png), then pair Planner Board with Day and the running dark timer with Progress. Capture all five screens at 2× from the same release build and disposable profile so the task names and study totals agree. Label the version and sample data, and link thumbnails to the full-size PNGs.

For release notes, pin images to the matching documentation revision so older releases keep their original appearance.

## Phase 1 · Minimal desktop exploration · December 2026

**Selected — Ultra Minimal.** The [offline gallery](prototypes/phase-1/Studyline.html) remains a comparison of three directions over one temporary study day; the [screen archive](prototypes/phase-1/Screens.html) preserves their captured states. Production desktop and extension surfaces now use the selected direction. Prototype state remains isolated from production data.

### What stays on Today

A student returning from lunch should be able to read the next task and start it without setting up a timer. Keep three groups visible at rest. The day line holds the date, optional exam countdown and daily goal. The current task holds one subject, estimate and start action. The queue holds at most three more tasks and quick entry. The hierarchy stays the same when the goal moves to a margin.

The rough 70% target informed the grouping. The existing session strip, timer scene, goal, checklist, streak, plan comparison, subjects, weekly chart, exams and history become three visible groups. This counts areas of attention. It does not measure cognitive load or the percentage of pixels removed.

| Direction | Composition and type | Interaction and trade-off |
| --- | --- | --- |
| [Ultra Minimal](prototypes/phase-1/Studyline.html#ultra) | An 830 px reading column, Manrope, paper white, ink actions and one orange status mark. Compact type for labels keeps task names and tabular time prominent. | Selecting a queue row promotes it in place. Enter starts from the canvas. The clock replaces the task headline. Scheduled times take one more step to see in Planner. |
| [Minimal Noir](prototypes/phase-1/Studyline.html#noir) | A narrow rail with the red book mark, a near-black work area and a charcoal schedule. Space Grotesk pairs with JetBrains Mono. Red identifies the action, active state and elapsed progress. | Up and Down move between scheduled blocks. The timeline disappears during study. The clock and task share a horizontal line on wide displays and stack on smaller ones. The rail costs some horizontal space. |
| [Minimal Companion](prototypes/phase-1/Studyline.html#companion) | A warm paper notebook with a sage current task, Fraunces headings, Nunito body and the goal in the margin. A cropped portrait sits on the task edge. | Add a 50-minute block inline or use the full editor. Choosing the portrait changes the study partner. Completing a task briefly shows the happy pose, with Undo available in text. The sidebar leaves less space for long titles. |

**Selection — Ultra Minimal.** It gives the current task the strongest reading order, keeps Start visible across the window range and has the fewest persistent controls during long sessions. Compare Noir if seeing scheduled start times before choosing a task is important. Test the Companion feedback with students who already use the illustrations.

### Production application

Today owns the study timer and completion summary. Pausing or taking a break freezes credited study time; finishing records the interval, while task completion stays explicit. Planner opens on the chronological agenda, with Board, Day, Week and Month available on demand. Progress groups the overview, syllabus and mock tests. Search, Focus Mode, Mini Timer, settings and optional cloud controls remain accessible without permanent dashboard panels.

The desktop applies Ultra Minimal typography and restrained surfaces while preserving saved appearance and accent preferences. The browser extension carries the same compact hierarchy into its popup, blocked-site settings, intervention, unlock and YouTube controls. Personal workflows continue to work offline; optional cloud features remain opt-in.

### Where the other features go

- **Today** changes from selection to timing to a brief summary. A pause or break freezes credited study time. Finish records the interval. Only Complete task checks the item. Continue later keeps the task selected. The timer stays reachable from other pages. Focus removes navigation and art. Mini keeps the same clock and controls.
- **Planner** starts with an agenda and folded completed tasks. The view selector holds Board, Day, Week and Month. Day separates planned and actual work. The date controls own notes and schedule copying. The editor retains recurrence, deadlines, checklists, topic links, priority and reminders under More details.
- **Progress** puts weekly time, syllabus coverage and the latest mock above one chart. Open details for intervals and subject totals. Syllabus and Mock tests have separate tabs. Topic completion is explicit. Session history, correction, filters, heatmaps and reports belong in detailed analytics.
- **Settings and search** keep appearance, subjects, goals, presets, desktop shortcuts, distraction controls, local data and optional cloud tools reachable. Keep recovery visible when needed. Keep app limits opt-in per interval. Protect the existing offline path and make sharing explicit.

The gallery uses a fixed example exam date. Closing or reloading discards all edits. The browser simulates desktop surfaces, timer transitions and representative forms. It does not run the native clock, change system settings, pair browsers, transfer files or connect to cloud services. See the [review guide](prototypes/phase-1/README.md) for shortcuts and verification.

## Focus Guard · integrated browser experience

The intervention stays a dedicated extension page, never an overlay on the lecture or PDF. Manrope, a compact Studyline wordmark, the current subject and task, a readable timer and one high-contrast return action keep the next step obvious. The blocked hostname appears in plain text; queries, fragments and private destinations never enter the page URL or logs. Save-for-later and unlock requests stay visually quieter than the return action.

Show the real countdown for timed sessions and a stopwatch for untimed ones. Keep per-second changes silent and motion off. The unlock dialog keeps a safe return option focused, leaves any reason unsaved and separates a Deep Focus emergency exit from ordinary temporary access. Approved lectures are reused in existing tabs before a new tab is opened, so returning never replays a lecture. A missing or disconnected session falls back to opening Studyline.

Studyline helps GATE CSE students decide what to study next and see where their day went. Every personal workflow works offline without an account. The desktop keeps the clock visible beside the work.

## Focus Guard feature 2 · Blocked sites

Keep [Blocked sites](../extension/blocking/tests/settings.png) separate from the allowed-site picker. Explain when access returns and that subdomains follow the parent domain. Show the configured count next to the heading. Use Manrope, a neutral surface, a restrained **Add** action and a visible keyboard focus ring. Let long domains and suggestions wrap.

Give each domain a named **Remove** action and a thin divider. Offer removed defaults as suggestions. Keep **Restore defaults** available when the list is empty. Show validation beside the input. If saving fails, retain the saved list and offer **Retry**. Never display a blocked URL's query or fragment in the intervention.

## Study block editor

Today and Planner share one dialog. Focus **Task** first. Group **Date**, **Start** and **Duration** on one row, then show **Subject (optional)**. Keep **Save** outside the scrolling area. Collapse **More details** on entry for both new and saved blocks.

Use the selected day and honor a selected time slot. Otherwise suggest the next ten-minute mark today or 09:00 on another day. Cap the suggestion at 23:50 and shorten the default hour when less time remains before midnight.

## Focus Mode and app limits

Keep full screen separate from app limits. Offer **Set app limits** during running study intervals in Focus Mode and Settings → Distractions. Use the existing dialog and one entry per line. Explain that allowing a browser permits all tabs.

Keep **Exit app limits** at full contrast even when the timer fades its controls. In full screen, place it opposite **Exit full screen**. Elsewhere, keep it in a dedicated footer next to the site picker. Include the same exit in the Windows tray and study window menu. Show startup and failure in words. Describe minimization, warnings and pauses by their actual effects.

## Ultra Minimal and companion compatibility

The selected design uses Manrope, a paper-and-ink workspace, thin separators and one restrained orange signal. Keep companion art opt-in and secondary to the task. Preserve saved appearance, accent and subject-color choices. Keep optional settings and cloud activity independent of offline study.

Prefer whitespace and separators over nested cards or shadows. The three primary destinations are Today, Planner and Progress. Keep Settings and search available from compact utilities; keep Focus Mode and Mini Timer reachable without permanent dashboard panels. Keep Ctrl+K available from any main page.

## Focus Guard feature 3 · YouTube Study Mode

Keep YouTube's player, title, resource links, captions and keyboard controls. Center a single lecture column up to 1280 px wide when suggestions disappear. Keep YouTube's columns for course playlists, open transcripts, visible chat and companion ads. Leave theater and fullscreen sizing to YouTube.

Place the Study Mode message inside the home feed. Use the page's light or dark background, Studyline's Manrope typography and ink-forward controls, with a visible keyboard focus ring. Show **Return to lecture** only when Studyline can reopen a lecture. On failure, announce the error and keep the button available for retry. Never cover the player with a prompt.

## Scene readability

Keep the illustrated skyline above the controls. Use a dark timer surface in every color mode, white tabular digits and the bright version of the selected accent for the primary action. Let the timer height shrink before the controls. Keep focus mode free of artwork. Keep goal stars on one row.

Use the same [illustrations and theme names](../src/renderer/companions.tsx) in Settings and the timer dialog. Distinguish still states with a book, muted color, cup or celebration stars and a visible status label. Disable transitions for reduced motion. Browser reminders use Peter Parker locally and do not need a new pairing permission.

| Saved scene | Companion | Setting |
| --- | --- | --- |
| Default or null | Peter Parker | Queens at sunset |
| meadow | Miles Morales | Brooklyn after dark |
| moonlit | Symbiote Spider-Man | Midnight skyline |
| nook | Spider-Man 2099 | Nueva York |
| gwen | Ghost-Spider | Dawn |

[Compare five layouts](prototypes/Timer.html). Panorama keeps timer actions together at both window sizes. Split view saves height, Portrait reduces the art, Clock first puts the digits on top, and Daylight uses a light card.

## Interface references

- [Fluent 2 layout](https://fluent2.microsoft.design/layout): align content to a 4 px spacing base, use whitespace and thin dividers, and let the timer dominate.
- [Fluent 2 buttons](https://fluent2.microsoft.design/components/web/react/core/button/usage): reserve the strongest action style for Start, Pause, and Resume. Label icon-only controls with accessible names and tooltips where useful.
- [Windows color](https://learn.microsoft.com/en-us/windows/apps/design/style/color): apply accent to meaningful actions and active states, with subject colors used as stable identifiers.
- [Nielsen Norman Group usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): make the timed subject and paused or break state visible, respond immediately to completion, and keep task completion reversible.
- [Windows motion](https://learn.microsoft.com/en-us/windows/apps/design/motion/): keep reactions brief and triggered by input; respect reduced motion.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): target 4.5:1 for normal text, 3:1 for large text and essential nontext cues, visible keyboard focus, and at least 24×24 CSS px targets or sufficient spacing. Representative theme checks are part of release QA; this is not a certification claim.

Show daily progress as a compact time-versus-goal line. Task completion is independent of finishing a session. The Board groups the selected date into To study, Up next and Done. Up next uses the first unfinished task unless the user selects one. Keep that choice per date in renderer memory. It does not change the scheduled time or a running session. Today starts the recommended task without requiring a plan.

## Theme tokens

[Ultra Minimal tokens](../src/renderer/ultra.css) set the paper, ink, divider and signal colors. Dark, Light, System and OLED appearance choices remain available. Existing accent keys remain compatible with saved settings and backups.

| Role | Dark | Light |
| --- | --- | --- |
| Canvas | #111214 | #FDFDFC |
| Surface | #191A1D | #FFFFFF |
| Ink | #F5F5F4 | #191A1B |
| Secondary text | #ADB2B5 | #646669 |
| Divider | #35363A | #E1E1DE |
| Signal | #FC9755 | #E86B32 |

## Type and layout

Use bundled Manrope with Segoe UI fallback. Set the body at 15 px or 17 px for Large. Use medium weight and reserve heavier weights for headings and primary actions. Use tabular numerals for clocks. Keep long names truncated in compact rows and readable in editors.

Use a 68 px header with room for Windows caption buttons. Cap the content width at 1090 px and the Today reading column at 902 px. Keep the three destinations visible at normal window sizes and use compact named icons when the header collapses. At narrow sizes, stack content and preserve access to the primary study action.

## Shared controls and states

The session bar, subject rows, tray, and mini timer show the same session. Keep the primary button in place during transitions.

| State | Display and action |
| --- | --- |
| First use | Offer GATE CSE setup or custom subjects without empty dashboard cards or zero-value metrics. |
| Idle | Show the recommended task, subject, estimate and one prominent **Start studying** action; keep daily progress, up to three next tasks and quick add compact. |
| Running | Make the timer, current subject and task primary. Keep **Pause** and **Finish** visible; collapse unrelated information. |
| Paused or break | Freeze credited study time, label the state and offer the appropriate resume or finish action. |
| Session complete | Show duration and the choice to complete the task or continue later. Suggest the next task without a forced form. |
| Interrupted | Show the last confirmed time and uncertain interval after sleep, crash, or inactivity. Offer **Exclude gap**, **Keep gap**, and **Edit end**. Exclude unresolved time from totals. |
| Save failed | Keep the edit visible. Show **Retry** beside the error. Never claim a successful save. |

Keep task completion separate from finishing a session. Switching pages, opening Focus Mode or Mini Timer must not fork or reset the active session.

## Views in navigation order

- **Today** leads with the date, optional exam countdown and daily progress, then the recommended task and a short queue. An empty day offers quick task creation. Starting never requires a plan.
- **Planner** opens on the chronological agenda with completed tasks collapsed. Calendar is available through the view selector alongside Board, Day, Week and Month. Preserve notes, schedule copying and the full task editor.
- **Progress** opens on an overview with at most three primary metrics and one chart. Syllabus and Mock Tests are separate sections. Put detailed analytics, intervals and subject totals behind an explicit action.
- **Settings** groups appearance, companion selection, subjects, goals, shortcuts, distractions, local data and optional cloud tools. Keep backup and recovery clear without interrupting the offline path.
- **Groups** and **Rankings** stay hidden until enabled. Show membership and sharing choices before joining. Rank consenting members within the selected group and period. Label the last update offline. Keep personal records independent of group availability.
- **Groups** and **Rankings** stay hidden until enabled. Show membership and sharing choices before joining. Rank consenting members within the selected group and period. Label the last update offline. Keep personal records independent of group availability.
- **Settings** opens from More. Group appearance, goals, subjects, shortcuts, idle recovery, tray behavior, privacy, and local backup controls. Use a left column for sections and move it above the content at 1100 px. Apply display and theme changes immediately. Show confirmation after a successful form save. Keep restore and deletion separate from exports.

## Focus and keyboard

Full-screen focus shows the subject, task and a large clock. Reveal controls on pointer movement or keyboard focus. Escape exits without pausing. The frameless Mini Timer has a drag grip, subject picker, elapsed time, pause or resume, and restore. Offer always-on-top. Restore within the current display bounds. Closing the Mini Timer leaves timing intact.

The tray menu shows current status, recent subjects, pause or resume, restore, and quit. Explain active timing before quit. Offer configurable global Ctrl+Alt+Space for pause or resume and Ctrl+Alt+S for subject search. Report shortcut conflicts inline.

Ctrl+K opens a 560 px command search with recent actions, subjects, tasks, and pages. Match codes such as DBMS. Show the verb on every result. Arrows select, Enter executes, and Escape restores focus. Support arrow navigation and Enter editing in the planner.

Use a 2 px focus ring with 2 px offset. Support Windows forced colors, reduced motion, and 200% zoom. Maintain 4.5:1 text contrast and 3:1 control contrast. Provide chart tables and keyboard alternatives to dragging. Announce timer state changes once. Keep per-second updates silent.

## Windows release adjustments

The app opens in Dark by user request. System theme remains available. A Windows renderer crash with native date fields led to explicit ISO date and 24-hour time entry with adjacent date navigation.

The final review set the planner scale to 90 pixels per hour, added a current-time line, and kept planned blocks outlined with a light fill. The Study Timer view uses its primary controls in place of the session strip. Today has direct task starts and a single planned marker on the goal track. Focus shows paused status and dims secondary controls during a running interval. The floating window is 304 by 92 logical pixels in its compact state. The Analytics bar chart has a legend, duration labels, and a visible marker for small nonzero actual values.

## Desktop prototypes for review · December 2026

**Earlier Patch experiments.** [Compare the five alternatives](prototypes/Patch.html) with keys 1–5. T, S and P switch screens. [Palette tokens](prototypes/patch.css) define Carbon (paper white, black and orange), Poppy (red and cream), Honey (sunflower and ink), Merlot (burgundy and blush) and Volt (charcoal and lime). Run `node docs/prototypes/inspect-patch.mjs` after rebuilding to check the previews offline.

Open the [offline prototype gallery](prototypes/Studyline.html) directly. These preserve the alternatives considered before implementing Patch. All five share a sample week, selected task, elapsed time, notes and edits in memory. Reload to reset. Use 1–5 to compare the same view, T for Today, S for Study timer, P for Planner, R to start or pause, F for focus, Esc to exit focus and Ctrl+K to search. Compare explains each direction.

| Direction | Type and color | How it works | Extension to other views |
| --- | --- | --- | --- |
| Transit | Manrope, navy rail, teal actions, orange train | Today connects tasks as stops. A train marks the interval. Planner pairs outlined and filled duration tracks on one scale. | Calendar lanes, prerequisite routes in Syllabus and planned versus actual bars in Analytics. Keep task and next stop in Mini. |
| Letterpress | Fraunces and Segoe UI, warm paper, vermilion ink | A dated spread pairs agenda and task. Large numerals replace the agenda in Timer. Choose a weekly column to reveal its day. | Expand the columns into Calendar. Use ruled tables for Analytics, a contents page for Syllabus and a thin elapsed rule in Mini. |
| Observatory | Space Grotesk and JetBrains Mono, midnight and brass | A calibrated dial anchors the queue. Timer moves subjects to the left. Planner keeps the clock beside a vertical week selector. | Use the agenda for Calendar and topic lists. Pair circular totals with exact values in Analytics. Reduce Mini to digits and an arc. |
| Patch | Nunito, lavender, yolk yellow, dark outlines | Mochi accompanies a checklist and half-hour stars. Tabs open the timer and a three-column task board. | Reuse tabs for Calendar, checklist groups for Syllabus, labeled stars for Analytics and a single expression in Mini. |
| Glasshouse | Outfit, mint, deep green and lime | Choose a subject first. The greenhouse sits beside the timer. Filter weekly blocks by subject. | Share subject filters across Calendar, Analytics and Syllabus. Keep the subject glyph and name in Mini. |

Keep text labels alongside subject colors, provide keyboard alternatives to dragging, remove illustration in focus mode and retain the existing offline and optional cloud boundaries. Retain the time grid, full editor, themes, recovery, settings and native Windows controls. The prototypes only simulate representative actions.

Rebuild with `node docs/prototypes/build.mjs`. Run `node docs/prototypes/inspect.mjs` using installed Chrome to exercise the local file offline and capture the fifteen views in `artifacts/prototypes`. The standalone file embeds the existing licensed typefaces, Lucide icons, original vector scenes and Studyline’s Mochi artwork.

## Focus Guard 1 · Browser companion

Use Manrope and neutral light-or-dark surfaces in the 352 px popup. Keep connection status beside the compact brand. Present phase, subject, task and remaining time in one timer panel. Use tabular numerals and leave stopwatch time blank. Keep the desktop action below the status rows.

Show connection and protection separately. Use **Timer only · no blocking** when enforcement modules are absent. Replace stale session details with pairing instructions on disconnect. Keep the private key hidden by default in **Settings → Distractions**. The connected browser exception in app limits requires a choice for each interval. Warn that Windows covers all profiles.

## Earlier desktop concepts · Mochi selected for 0.1.2

Open the [interactive comparison](designs/Studyline.html) offline. Each concept shows the same sample study day. The gallery shares temporary state across designs and resets when reloaded. This gallery preserves earlier visual concepts; the current production direction is Ultra Minimal.

| Concept | Primary interaction | Visual direction |
| --- | --- | --- |
| [Drift](designs/Drift.png) | Stay with one task and switch subjects from the dock | Original lakeside sunset, peach controls, Manrope |
| [Folio](designs/Folio.png) | Read the daily agenda beside the current session | Illustrated citrus branch, ivory paper, forest green, Fraunces |
| [Tempo](designs/Tempo.png) | Start a session and select subjects with F1–F4 | Graphite studio controls, orange dial, JetBrains Mono |
| [Mochi](designs/Mochi.png) | Check off tasks and earn an hourly star | Original study cat, blue sky, butter yellow, rounded lettering |
| [Summit](designs/Summit.png) | Compare each subject with its daily goal | Monochrome [mountain photograph](https://images.unsplash.com/photo-1454496522488-7a8e488e8606), cobalt marks, white ledger |

Rebuild with `node docs/designs/build.mjs`. Run `node docs/designs/inspect.mjs` with Chrome installed to exercise each concept and refresh the screenshots. The HTML embeds artwork, fonts, Lucide icons and license notices.

## Focus Guard · Feature 4 · YouTube study resources

Show the approval count beside the heading. Before study, explain that an empty list blocks every YouTube page. Keep the URL and optional course name above the list. A watch link with a playlist ID approves only the video. Show that scope while pasting. Use the ink-forward primary action for adding or saving. Keep Open, Rename and Remove beside each resource, with the type and ID readable beneath named entries. Explain how to load later lectures or approve one separately. Keep failed edits visible.

## Focus Guard · Feature 5 intentional unlock

Use a neutral light-or-dark panel with the current protection level, a brief prompt and a high-contrast **Return to study** action above the secondary choices. Show only the hostname in the prompt. Use tabular Manrope digits. Keep per-second changes silent and motion off. Preserve cancellation through reason entry. Leave the reason blank and unsaved. Deep Focus separates **Emergency exit** from **End protection now** and describes the effect across tabs before confirmation.

[Gentle](../extension/unlock/screens/gentle.png) · [Strict countdown](../extension/unlock/screens/strict.png) · [Reason entry](../extension/unlock/screens/reason.png) · [Deep Focus](../extension/unlock/screens/deep.png)
## Focus Guard · Feature 6 · Return to study

On the dedicated browser page, show a compact Studyline wordmark, short explanation, current task and one high-contrast return button on a neutral light-or-dark surface. Use Manrope and tabular time. A thin rule separates the subject from the task. Keep saved links and access requests visually quieter than the return action. Show no previews of the blocked destination.

Let long titles wrap and reduce vertical gaps on short windows. Keep the button label specific to the known destination. In access dialogs, focus the safe return option or reason field and restore focus on Escape. Limit motion to brief button feedback and honor reduced motion. See the [desktop](../extension/intervention/tests/screenshots/1366.png) and [narrow](../extension/intervention/tests/screenshots/390.png) fixtures.
