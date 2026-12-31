<div align="center">

<img src="resources/icon.png" alt="" width="76" />

# Studyline

**An offline study planner and focus timer for Windows.**

Plan your day and compare scheduled tasks with time studied. No account required.

[**Download for Windows x64**](https://github.com/Yousuf-Wizdan/STUDY/releases/latest) · [Screenshots](#screenshots) · [Chrome and Edge](#focus-guard-for-chrome-and-edge) · [Build from source](#build-from-source)

<a href="docs/screenshots/today.png"><img src="docs/screenshots/today.png" alt="Today shows a 50-minute Algorithms task, three tasks for later, and 2 hours 40 minutes toward a 5-hour goal." width="920" /></a>

</div>

## Install on Windows

Choose one Windows x64 build below. You can always find the [latest release](https://github.com/Yousuf-Wizdan/STUDY/releases/latest) on GitHub.

| Download | When to use it |
| --- | --- |
| [Installer 0.1.4](https://github.com/Yousuf-Wizdan/STUDY/releases/download/v0.1.4/Studyline-Setup-0.1.4.exe) | Install Studyline with Start menu and desktop shortcuts. |
| [Portable 0.1.4](https://github.com/Yousuf-Wizdan/STUDY/releases/download/v0.1.4/Studyline-Portable-0.1.4.exe) | Run the app without installing it. Your records still live in your Windows profile. |
| [Extension 1.0.1](https://github.com/Yousuf-Wizdan/STUDY/releases/download/v0.1.4/Studyline-Extension-1.0.1.zip) | Add optional [browser protection](#focus-guard-for-chrome-and-edge) to either desktop build. |

Windows may warn about unsigned builds. To check your downloads, open PowerShell in the download folder and compare each hash with [SHA256SUMS.txt](https://github.com/Yousuf-Wizdan/STUDY/releases/download/v0.1.4/SHA256SUMS.txt) from the same release.

```powershell
Get-FileHash -Path .\Studyline-*.exe, .\Studyline-*.zip -Algorithm SHA256
```

The screenshots show the Studyline 0.1.4 layout with sample data. In [v0.1.3](https://github.com/Yousuf-Wizdan/STUDY/releases/tag/v0.1.3), the timer has its own **Study Timer** tab and Planner opens on **Board**.

## Your first study session

1. On **Today**, choose **Custom subject** or **Set up GATE CSE**. The editable GATE outline includes 11 subjects and 44 topics.
2. Choose **Add task**, give it a subject and a time, then save. To work without a schedule, start directly from a subject.
3. Open **⋯** beside **Start studying** to choose **Stopwatch**, **Countdown**, or **Pomodoro**. The task estimate and timer length are independent.
4. Select **Start studying**. Pauses and breaks stop the study clock. Select **Finish** to save your time. For a linked task, choose **Complete task** to check it off or **Continue later** to leave it open.

Set your daily target, time zone, and the start of your study day in **Settings → Goals**. If you study past midnight, a later start keeps those hours with the previous day.

## Screenshots

Select a screenshot to see it at full resolution.

### Plan the day

Planner opens on [Agenda](docs/screenshots/agenda.png). Choose **Study next** to bring a task to Today without changing its scheduled time. Use **Day** to drag or resize blocks in ten-minute steps, or switch to **Week** or **Month** to plan ahead.

| Board | Day |
| --- | --- |
| [![Board groups tasks into To study, Up next, and Done.](docs/screenshots/board.png)](docs/screenshots/board.png) | [![Day compares planned blocks with recorded study intervals and lists time logged per task.](docs/screenshots/planner.png)](docs/screenshots/planner.png) |

### Stay with the task

Open **Focus Mode** for a full-screen clock. Press **Esc** to return without pausing. Under **Settings → Appearance**, choose Light, Dark, OLED, or System and optionally turn on one of five illustrated study companions.

| Today in dark mode | Focus Mode |
| --- | --- |
| [![A running Algorithms session with an optional illustration, break controls, and daily goal.](docs/screenshots/companions.png)](docs/screenshots/companions.png) | [![Full-screen countdown with the task, subject switcher, and daily progress.](docs/screenshots/focus.png)](docs/screenshots/focus.png) |

For a lecture or PDF, press **Ctrl+Shift+T** to float the **Mini timer** above your notes. Expand it to switch subjects or adjust the always-on-top setting.

<p align="center">
  <a href="docs/screenshots/mini-timer.png"><img src="docs/screenshots/mini-timer.png" alt="Mini timer showing Shortest paths with pause and finish controls." width="304" /></a>
</p>

### Review the week

**Progress** shows seven days of study time, syllabus coverage, and your latest mock score. Open [Syllabus](docs/screenshots/syllabus.png) to log revisions or filter for topics due for review. **Detailed analytics** compares planned and recorded time by date, subject, and category.

| Progress | Detailed analytics |
| --- | --- |
| [![Weekly study time beside 64% syllabus coverage and a mock score of 72 out of 100.](docs/screenshots/progress.png)](docs/screenshots/progress.png) | [![Weekly report with filters and paired bars for planned and actual hours.](docs/screenshots/analytics.png)](docs/screenshots/analytics.png) |

## Focus Guard for Chrome and Edge

The optional extension follows the desktop timer. During study intervals it can block listed sites, limit YouTube to approved lectures and playlists, and hide recommendations and comments. Pausing, taking a break, or finishing releases protection.

<table>
  <tr>
    <td width="34%"><a href="docs/screenshots/companion-study.png"><img src="docs/screenshots/companion-study.png" alt="Paired extension showing the active Algorithms session with Strict protection on." /></a></td>
    <td width="66%"><a href="docs/screenshots/focus-guard.png"><img src="docs/screenshots/focus-guard.png" alt="A blocked site offers a return to the approved lecture, saving the link, or requesting temporary access." /></a></td>
  </tr>
</table>

1. Extract the extension ZIP into a folder you can keep. Open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, choose **Load unpacked**, and select that folder.
2. In Studyline, open **Settings → Distractions → Browser protection**. Enable protection, expand **Connect Chrome or Edge**, and choose **Show pairing key**.
3. Paste the private key into the extension popup and select **Connect**. Hide the key in Studyline. Repeat for each browser profile you want to protect.

The extension requests access to HTTP and HTTPS sites to apply your rules. Pairing runs locally. See the [companion guide](docs/COMPANION.md) for permissions, playlist setup, and connection help.

**Windows app limits** work separately. During a session, choose **Set app limits** in Focus Mode to minimize unlisted apps. Allowing a browser permits all its tabs and profiles. **Exit app limits** leaves the timer running.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+Space` | Start, pause, or resume the timer |
| `Ctrl+Shift+T` | Show or hide the Mini timer |
| `Ctrl+Shift+Y` | Show or hide Studyline |
| `Ctrl+Shift+F` | Toggle Focus Mode |
| `Ctrl+K` | Search pages, subjects, and tasks in Studyline |
| `Esc` | Close a dialog or leave Focus Mode |

The first four shortcuts work globally. Change or disable them in **Settings → Desktop**.

## Records and backups

Both Windows builds save your SQLite database under `%APPDATA%\Studyline`. If sleep or a crash interrupts a session, review the gap before resuming or save only the confirmed time.

- Studyline keeps the last 14 daily JSON backups by default. Manage backups in **Settings → Data**. Export JSON or SQLite before restoring a backup, since restoring replaces local records and settings.
- **Progress → Detailed analytics** exports all sessions or a filtered daily report as CSV.
- **Planner → Month** imports and exports calendar events as ICS files.

Study groups, leaderboards, and manual cloud backups use [optional Supabase setup](docs/CLOUD.md). Planning, timing, reports, and local backups work offline.

## Build from source

Use Windows x64 and Node.js 22.12 or later. From the repository root, run the following in PowerShell.

```powershell
npm ci
npm run dev
```

This builds and launches the Electron app. For the browser companion, load `dist/extension` unpacked using the [pairing steps](#focus-guard-for-chrome-and-edge).

<details>
<summary>Development, tests, and packaging</summary>

| Command | Purpose |
| --- | --- |
| `npm run check` · `npm run lint` | Check TypeScript and run ESLint |
| `npm test` | Run the unit tests |
| `npm run build` | Build the React UI, Electron processes, and extension |
| `npm run build:extension` | Rebuild just the extension |
| `npm run test:e2e` | Exercise the desktop app with a disposable profile |
| `npm run test:companion` | Test desktop pairing and timer updates in Chromium |
| `npm run test:integration` | Test browser protection against local fixtures |
| `npm run test:performance` | Measure startup and idle resource use |
| `npm run package:win` | Write the installer and portable executable to `release/` |

For browser tests, run `npx playwright install chromium` and leave local port `49723` free. Run the two suites separately. On Windows, point the integration test to the installed Chromium executable.

```powershell
$env:CHROMIUM = node -p "require('playwright').chromium.executablePath()"
npm run test:integration
```

</details>

[Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md) · [Implementation and QA](TASKS.md)
