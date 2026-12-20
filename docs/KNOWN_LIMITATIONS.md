# Known limitations

- Focus Guard is verified in a disposable Chromium build of the production extension. Branded Chrome and Edge store installs, managed profiles, incognito, live signed-in YouTube playback and physical window focus were not available on the Linux integration host. Course membership comes from loaded playlist rows, so remote edits require a fresh snapshot and virtualized rows can lose approval. Temporary grants end on worker eviction or browser restart.
- Deep Focus emergency exit lifts protection for the current desktop session only after a deliberate desktop acknowledgement. It does not end the study timer, change app limits or write a permanent exception. The Electron workflow and native Windows focus suite require a Windows desktop with `powershell.exe` and an X display.

- Strict distraction handling pauses study timing when it detects a flagged foreground application. Windows process blocking, website detection, a browser extension, and Google Calendar OAuth are outside this release.
- The planner can copy a previous day as a reusable schedule. It has no named template library. Weekly scheduling uses the task editor. Day view supports drag and resize.
- ICS import supports common date-only, floating, and UTC events. It does not expand external recurrence rules or interpret custom VTIMEZONE definitions.
- The GATE CSE template is an editable outline using [IIT Guwahati's 2026 CS syllabus](https://gate2026.iitg.ac.in/doc/GATE2026_Syllabus/CS_2026_Syllabus.pdf). Weak topics can be recorded in mock notes. The app does not infer them from question-level scores.
- Personal cloud backups are explicit uploads and restores. Automatic merging, friend lists, friends-only rankings, cloud account deletion, and server-attested session records are outside this release. Database policies were tested locally. A live Supabase deployment and realtime reconnection remain unverified.
- Crash recovery credits the last confirmed checkpoint and lets you choose what to do with the gap. The automated sleep test dispatches Electron's suspend and resume events. Physical sleep, multiple monitors, Windows login startup, and system-wide keystroke delivery were outside the automated run.
- Builds are unsigned x64 executables. Windows can show a reputation warning. The release does not publish automatic updates.
- Native Chromium date/time controls crashed when rendered on the test host. Date and time fields use keyboard entry with explicit formats.
