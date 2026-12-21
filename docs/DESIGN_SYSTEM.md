# Studyline design system

## Focus Guard · integrated browser experience

The intervention stays a dedicated extension page, never an overlay on the lecture or PDF. Brooklyn Noir charcoal, a centered Peter Parker illustration, the current subject and task, and one red return action keep the next step obvious. The blocked hostname appears in plain text; queries, fragments and private destinations never enter the page URL or logs. Save-for-later and unlock requests stay visually quieter than the return action.

Show the real countdown for timed sessions and a stopwatch for untimed ones. Keep per-second changes silent and motion off. The unlock dialog keeps a safe return option focused, leaves any reason unsaved and separates a Deep Focus emergency exit from ordinary temporary access. Approved lectures are reused in existing tabs before a new tab is opened, so returning never replays a lecture. A missing or disconnected session falls back to opening Studyline.

Studyline helps GATE CSE students decide what to study next and see where their day went. Every personal workflow works offline without an account. The desktop keeps the clock visible beside the work.

## Focus Guard feature 2 · Blocked sites

Keep [Blocked sites](../extension/blocking/tests/settings.png) separate from the allowed-site picker. Explain when access returns and that subdomains follow the parent domain. Show the configured count next to the heading. Use the Brooklyn Noir surface, Nunito, a red **Add** action and a visible keyboard focus ring. Let long domains and suggestions wrap.

Give each domain a named **Remove** action and a thin divider. Offer removed defaults as suggestions. Keep **Restore defaults** available when the list is empty. Show validation beside the input. If saving fails, retain the saved list and offer **Retry**. Never display a blocked URL's query or fragment in the intervention.

## Study block editor

Today and Planner share one dialog. Focus **Task** first. Group **Date**, **Start** and **Duration** on one row, then show **Subject (optional)**. Keep **Save** outside the scrolling area. Collapse **More details** on entry for both new and saved blocks.

Use the selected day and honor a selected time slot. Otherwise suggest the next ten-minute mark today or 09:00 on another day. Cap the suggestion at 23:50 and shorten the default hour when less time remains before midnight.

## Focus Mode and app limits

Keep full screen separate from app limits. Offer **Set app limits** during running study intervals in Focus Mode and Settings → Distractions. Use the existing dialog and one entry per line. Explain that allowing a browser permits all tabs.

Keep **Exit app limits** at full contrast even when the timer fades its controls. In full screen, place it opposite **Exit full screen**. Elsewhere, keep it in a dedicated footer next to the site picker. Include the same exit in the Windows tray and study window menu. Show startup and failure in words. Describe minimization, warnings and pauses by their actual effects.

## Brooklyn Noir with Spider-Man companions

The selected design uses a near-black and charcoal workspace, signal-red actions, Nunito and a red open-book mark. Keep character colors inside the illustrated banner. Preserve colors users explicitly assigned to subjects. Keep optional settings and cloud activity independent of offline study.

Use 20 px panel radii, thin outlines, soft shadows and thin checklist dividers. The main navigation uses folder tabs. Today, Study Timer and Planner stay visible. More contains secondary pages and the compact tab toggle. Keep Ctrl+K available from any main page.

## Focus Guard feature 3 · YouTube Study Mode

Keep YouTube's player, title, resource links, captions and keyboard controls. Center a single lecture column up to 1280 px wide when suggestions disappear. Keep YouTube's columns for course playlists, open transcripts, visible chat and companion ads. Leave theater and fullscreen sizing to YouTube.

Place the Study Mode message inside the home feed. Use the page's light or dark background, Brooklyn Noir text colors and a visible keyboard focus ring. Show **Return to lecture** only when Studyline can reopen a lecture. On failure, announce the error and keep the button available for retry. Never cover the player with a prompt.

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

Show real daily progress and a single row of up to 12 stars. The daily target determines the time each star represents. Task completion is independent of finishing a session. The Board groups the selected date into To study, Up next and Done. Up next uses the first unfinished task unless the user selects one. Keep that choice per date in renderer memory. It does not change the scheduled time or a running session. While idle, Today, Study Timer and the session strip can start today’s next block if its subject is available.

## Theme tokens

[Brooklyn Noir tokens](../src/renderer/patch.css) apply to every window. Dark opens by default. System follows Windows. OLED uses a black canvas and a darker surface. Keep stored accent keys compatible with existing backups. Display the existing Mochi key as Brooklyn Noir, Teal as Honey, Blue as Coral and Violet as Rose.

| Role | Dark | Light |
| --- | --- | --- |
| Canvas | #111315 | #F6F4F4 |
| Surface | #1B1E20 | #FFFEFE |
| Ink | #F5F5F3 | #241D1E |
| Secondary text | #ADB2B5 | #625558 |
| Action | #EE4148 | #B51F2E |
| On action | #191A1C | #FFFFFF |
| Timer | #191B1D | #191B1D |
| Daily goal | #2C1D20 | #F7E9EA |

## Type and layout

Use bundled Nunito with Segoe UI fallback. Set the body at 15 px or 17 px for Large. Use medium weight and reserve heavy weight for headings, navigation, and primary actions. Use tabular numerals for clocks. Keep long names truncated in compact rows and readable in editors.

Use a 64 px header with room for Windows caption buttons. Keep the session strip below it on secondary pages. Cap the content width at 1250 px. Stack the dashboard and timer columns at 930 px. At 760 px and below use named icon tabs and stack the board. Keep both lanes of the day grid accessible.

## Shared controls and states

The session bar, subject rows, tray, and mini timer show the same session. Keep the primary button in place during transitions.

| State | Display and action |
| --- | --- |
| First use | Offer **Add GATE subjects** and **Add subject**. Leave history empty. |
| Idle | Show the next linked block or the last available subject and **Start**. Open the subject picker if none exists. |
| Running | Show subject, task, elapsed time, **Pause**, **Switch**, and **Finish**. |
| Paused | Freeze elapsed time. Show **Paused**, **Resume**, and **Finish**. Exclude the gap. |
| Interrupted | Show the last confirmed time and uncertain interval after sleep, crash, or inactivity. Offer **Exclude gap**, **Keep gap**, and **Edit end**. Exclude unresolved time from totals. |
| Save failed | Keep the edit visible. Show **Retry** beside the error. Never claim a successful save. |

Each 48 px subject row has a play button, code, name, and daily total. Play on another row ends the previous interval and starts the new one at the same instant. Show a brief switch notice with **Undo** to restore the previous selection and correct attribution. Keep task completion separate from finishing a session.

## Views in navigation order

- **Today** leads with the date, studied time against the daily goal, and paired time rules. Put pinned subject rows beside the next block and task list. If the day is empty, offer **Plan a block**. Starting requires no plan.
- **Timer** centers elapsed time above session controls. Show the linked task, subject picker, and today's intervals below. Open an interval to correct its bounds and preview the change in totals.
- **Planner** opens on Board. Day places date controls over a shared time axis at 90 px per hour. Label hours and mark now. Drag or enter times to create outlined planned blocks. Snap plan edits to ten minutes. Draw solid actual intervals at exact times. Selecting a short interval opens its full details. **Start task** carries the subject and task into the timer. Preserve the plan when work runs late.
- **Calendar** shows a month with daily totals and paired rules. Select a date to inspect its sessions and open that day in Planner. Distinguish future dates from recorded zeroes.
- **Analytics** starts with date range and subject filters. Follow with planned and actual totals, daily bars, subject breakdown, and source intervals. Sum elapsed seconds before rounding. Split intervals at local day boundaries. Exclude breaks and duplicate time. Label manual corrections. Show an absent goal as **No goal**. Let actual time exceed the goal.
- **Syllabus** groups topics by subject. Show completed counts, revision dates, and filters for unfinished or due topics. A topic opens its tasks, study history, and **Start**. Only explicit completion changes coverage.
- **Groups** and **Rankings** stay hidden until enabled. Show membership and sharing choices before joining. Rank consenting members within the selected group and period. Label the last update offline. Keep personal records independent of group availability.
- **Settings** opens from More. Group appearance, goals, subjects, shortcuts, idle recovery, tray behavior, privacy, and local backup controls. Use a left column for sections and move it above the content at 1100 px. Apply display and theme changes immediately. Show confirmation after a successful form save. Keep restore and deletion separate from exports.

## Focus and keyboard

Full-screen focus shows the subject, task, and a clock sized between 80 and 180 px. Reveal controls on pointer movement or keyboard focus. Escape exits without pausing. The frameless 304 by 80 px mini timer has a drag grip, subject picker, elapsed time, pause or resume, and restore. Offer always-on-top. Restore within the current display bounds. Closing the mini timer leaves timing intact.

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

Use the existing Brooklyn Noir colors, Nunito and local Peter Parker illustration in the 352 px popup. Keep connection status beside the brand. Present phase, subject, task and remaining time in one timer panel. Use tabular numerals and leave stopwatch time blank. Keep the desktop action below the status rows.

Show connection and protection separately. Use **Timer only · no blocking** when enforcement modules are absent. Replace stale session details with pairing instructions on disconnect. Keep the private key hidden by default in **Settings → Distractions**. The connected browser exception in app limits requires a choice for each interval. Warn that Windows covers all profiles.

## Earlier desktop concepts · Mochi selected for 0.1.2

Open the [interactive comparison](designs/Studyline.html) offline. Each concept shows the same sample study day. The gallery shares temporary state across designs and resets when reloaded. The installed app still uses the release design.

| Concept | Primary interaction | Visual direction |
| --- | --- | --- |
| [Drift](designs/Drift.png) | Stay with one task and switch subjects from the dock | Original lakeside sunset, peach controls, Manrope |
| [Folio](designs/Folio.png) | Read the daily agenda beside the current session | Illustrated citrus branch, ivory paper, forest green, Fraunces |
| [Tempo](designs/Tempo.png) | Start a session and select subjects with F1–F4 | Graphite studio controls, orange dial, JetBrains Mono |
| [Mochi](designs/Mochi.png) | Check off tasks and earn an hourly star | Original study cat, blue sky, butter yellow, rounded lettering |
| [Summit](designs/Summit.png) | Compare each subject with its daily goal | Monochrome [mountain photograph](https://images.unsplash.com/photo-1454496522488-7a8e488e8606), cobalt marks, white ledger |

Rebuild with `node docs/designs/build.mjs`. Run `node docs/designs/inspect.mjs` with Chrome installed to exercise each concept and refresh the screenshots. The HTML embeds artwork, fonts, Lucide icons and license notices.

## Focus Guard · Feature 4 · YouTube study resources

Show the approval count beside the heading. Before study, explain that an empty list blocks every YouTube page. Keep the URL and optional course name above the list. A watch link with a playlist ID approves only the video. Show that scope while pasting. Use the Patch primary button for adding or saving. Keep Open, Rename and Remove beside each resource, with the type and ID readable beneath named entries. Explain how to load later lectures or approve one separately. Keep failed edits visible.

## Focus Guard · Feature 5 intentional unlock

Embed one charcoal panel with the current protection level, a brief prompt and a red **Return to study** action above the secondary choices. Show only the hostname in the prompt. Use tabular Nunito digits on the timer surface. Keep per-second changes silent and motion off. Preserve cancellation through reason entry. Leave the reason blank and unsaved. Deep Focus separates **Emergency exit** from **End protection now** and describes the effect across tabs before confirmation.

[Gentle](../extension/unlock/screens/gentle.png) · [Strict countdown](../extension/unlock/screens/strict.png) · [Reason entry](../extension/unlock/screens/reason.png) · [Deep Focus](../extension/unlock/screens/deep.png)
## Focus Guard · Feature 6 · Return to study

On the dedicated browser page, center the Peter Parker illustration, a short explanation, the current task and one red return button on Brooklyn Noir charcoal. Use bundled Nunito, a small book wordmark and tabular time. Thin rules frame the subject. Keep saved links and access requests visually quieter than the return action. Show no previews of the blocked destination.

Let long titles wrap. Reduce the illustration and gaps on short windows. Keep the button label specific to the known destination. In access dialogs, focus the safe return option or reason field and restore focus on Escape. Limit motion to brief button feedback and honor reduced motion. See the [desktop](../extension/intervention/tests/screenshots/1366.png) and [narrow](../extension/intervention/tests/screenshots/390.png) fixtures.
