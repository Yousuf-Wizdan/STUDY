<div align="center">

<img src="resources/icon.png" alt="Studyline Mochi Icon" width="128" />

# Studyline

### *Meet Mochi — the cozy Windows study desk that keeps your clock ticking and your distractions out.*

![Platform](https://img.shields.io/badge/Windows-x64-1b3058?style=flat-square&logo=windows&logoColor=white)
![Version](https://img.shields.io/badge/Release-0.1.3-ffb27e?style=flat-square&labelColor=211e22)
![Offline First](https://img.shields.io/badge/Offline--First-SQLite-286f65?style=flat-square)
![Electron + React](https://img.shields.io/badge/Electron%20%2B%20React-TypeScript-718de3?style=flat-square)

<br />

<img src="docs/screenshots/volt.png" alt="Studyline Today with the Volt theme" width="900" />

</div>

---

Most study timers feel like either a spreadsheet or a nagging alarm clock. **Studyline** gives you a calm study buddy instead: an offline-first Windows planner, focus timer, and exam tracker starring **Mochi** — a headphone-wearing orange cat who studies beside you, naps when you pause, takes breaks when you do, and pops a little **`✦ Yay!`** when you cross something off your list.

No account required. No browser tabs stealing your attention. Just open it, pick a subject, and hit **Start**.

---

## Pick Your Study Vibe

Volt opens with a charcoal background and lime controls. Use the palette button on the timer to switch between Volt and three illustrated scenes. Studyline remembers your selection locally.

<table>
  <tr>
    <td width="33%" align="center">
      <strong>🌙 Moonlit Campsite</strong><br />
      <sub>Starry lake nights &amp; warm charcoal</sub><br /><br />
      <img src="docs/screenshots/hero-moonlit.png" alt="Moonlit campsite scene" />
    </td>
    <td width="33%" align="center">
      <strong>🌿 Sunny Meadow</strong><br />
      <sub>Crisp daylight &amp; vanilla paper</sub><br /><br />
      <img src="docs/screenshots/scene-meadow.png" alt="Sunny meadow scene" />
    </td>
    <td width="33%" align="center">
      <strong>🌧️ Rainy Study Nook</strong><br />
      <sub>Warm desk lamp &amp; city rain</sub><br /><br />
      <img src="docs/screenshots/scene-nook.png" alt="Rainy study nook scene" />
    </td>
  </tr>
</table>

> **Mood-synced Mochi:** Mochi reacts to your real timer state — settled in while you focus, waiting patiently when paused, taking a breather on Pomodoro breaks, and cheering you on when you finish a task:

<div align="center">
  <img src="docs/screenshots/mochi-yay.png" alt="Mochi celebrating task completion" width="760" />
</div>

---

## Built for Real Study Days

Planner opens on **Board**. Select **Up next** to bring a block with a subject into Today and Study Timer. This choice lasts until you close Studyline and leaves the schedule intact. Select **Day** for the ten-minute grid or **Week** and **Month** for a longer view.

![Studyline task board](docs/screenshots/board.png)

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📅 10-Minute Planned vs. Actual Planner</h3>
      <p>
        Sketch your day in 10-minute blocks on the left, then watch solid actual intervals fill in beside your plan as you study. Includes a 7-day strip, recurring tasks, checklists, deadlines, and paper-style daily notes.
      </p>
      <img src="docs/screenshots/planner.png" alt="Studyline 10-minute Planner view" />
    </td>
    <td width="50%" valign="top">
      <h3>📊 Honest Study Analytics</h3>
      <p>
        Filter by day, week, month, year, subject, or study category (Lectures, Problem solving, PYQ practice, Revision, Mock tests). Export full sessions to CSV or shareable reports.
      </p>
      <img src="docs/screenshots/analytics.png" alt="Studyline Analytics view" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎯 Full-Screen Focus Mode</h3>
      <p>
        One click (or <code>Ctrl+Shift+F</code>) hides the tabs, planner, and clutter—leaving just your subject, your task, your daily goal bar, and giant crisp digits. Press <code>Esc</code> to pop right back out without pausing.
      </p>
      <img src="docs/screenshots/focus.png" alt="Studyline full-screen Focus Mode" />
    </td>
    <td width="50%" valign="top">
      <h3>📌 Always-on-Top Mini Timer</h3>
      <p>
        Reading a PDF, watching a lecture, or solving problems in another window? Dock the compact 304×92 floating timer above your notes with pause, finish, and quick subject switching.
      </p>
      <br />
      <div align="center">
        <img src="docs/screenshots/mini-timer.png" alt="Studyline floating mini timer" width="340" />
      </div>
    </td>
  </tr>
</table>

### What else is tucked inside?
- **⭐ Hourly Daily Goal Stars & Streaks** — Set your daily target (default 8h, up to 12 stars) and watch the progress bar and stars fill in real time, even before your first full star.
- **🎓 GATE CSE Ready Out of the Box** — One-click **Choose GATE subjects** setup, topic syllabus tracking, revision history, and mock test score logs.
- **🛡️ Crash & Sleep Recovery** — Windows went to sleep mid-session? Studyline detects uncertain gaps and lets you **Exclude gap**, **Keep gap**, or **Edit end** instead of corrupting your stats.
- **Optional app limits**. Start studying, then choose **Set app limits** in Focus Mode or Settings → Distractions. List executable names such as `Notepad.exe`. Studyline tries to minimize other foreground windows. Windows system tools remain available and elevated apps may resist minimization.
- **Allowed sites**. Add full HTTPS addresses and use **Open allowed site**. Studyline checks the host and port for pages and frames in its separate window. Each entry allows all paths on that origin. Other origins can still supply resources such as images. Leave regular browsers off the app list to avoid allowing every tab.
- **Exit app limits** in Studyline, the study window menu or the tray keeps the timer running. Pausing, switching subjects, ending the interval or quitting also releases limits. Lists stay local. Each interval requires a fresh opt-in. The separate foreground monitor can log, warn or pause study time when limits are off.
- **🎨 4 Themes × 4 Accents** — `Dark`, `Light`, `OLED`, and `System` paired with `Volt`, `Honey`, `Coral`, or `Rose` accents.
- **💾 Your Data Stays Yours** — Local SQLite storage with automatic backups plus one-click SQLite, JSON, CSV, and ICS import/export.

---

## Focus Guard · Chrome & Edge

Studyline's companion extension follows your desktop timer and protects a study session across paired browser profiles. It redirects listed distractions such as Kick and Twitch to a calm intervention with one-click return, restricts YouTube to approved lectures and course playlists, hides feed recommendations and comments, and adds a deliberate unlock delay before temporary access. Gentle, Strict and Deep Focus levels share one session state from Studyline.

![Return-to-study intervention](artifacts/screens/focus-guard-intervention.png)
![Strict unlock countdown](artifacts/screens/focus-guard-strict.png)

The extension is built locally into `dist/extension` and loaded unpacked. See [companion setup and privacy](docs/COMPANION.md) for Chrome and Edge installation, pairing and troubleshooting. Everything stays on the local machine: no account, API key, telemetry or cloud service is involved. Windows app limits and the isolated allowed-site window remain separate and unchanged.

---

## Install on Windows

Grab either artifact from [`release/`](release/) after building (or from your downloaded release):

| Option | File | Best for |
| --- | --- | --- |
| **Installer** | `Studyline-Setup-0.1.3.exe` | Standard Windows install with Start Menu &amp; Desktop shortcuts |
| **Portable** | `Studyline-Portable-0.1.3.exe` | Zero-install single `.exe` you can run from anywhere |

Both store your study database under your Windows roaming `AppData` folder. Because the release is self-signed/unsigned, Windows SmartScreen may ask once — choose **More info → Run anyway**.

---

## Keyboard Kung-Fu

| Shortcut | Move |
| --- | --- |
| `Ctrl+Shift+Space` | Start, pause, or resume your active timer globally |
| `Ctrl+Shift+T` | Summon or dismiss the floating mini timer |
| `Ctrl+Shift+Y` | Show or hide Studyline from anywhere |
| `Ctrl+Shift+F` | Toggle full-screen Focus Mode |
| `Ctrl+K` | Open the command palette to jump to any page, subject, or task |
| `Esc` | Exit Focus Mode or close any dialog |

*(Global shortcuts can be customized anytime in **Settings → Shortcuts**.)*

---

## Build & Hack Locally

Requires **Windows x64** and **Node.js 22.12+**.

```powershell
# 1. Install dependencies
npm ci

# 2. Build and launch the desktop app
npm run dev
```

<details>
<summary><strong>All dev, test, and Windows packaging commands</strong></summary>

```powershell
npm run check            # TypeScript typecheck (tsc --noEmit)
npm run lint             # ESLint across src, tests, and scripts
npm test                 # Vitest unit tests (19 tests)
npm run test:e2e         # Build + Playwright Electron E2E suite (disposable profile)
npm run test:performance # Startup & idle resource measurement
npm run build            # Vite renderer + esbuild main/preload bundles
npm run package:win      # Build NSIS installer + Portable .exe into release/
```

The Electron E2E suite uses an isolated temporary profile so your real study history stays untouched, and saves fresh screenshots under `artifacts/screens/`. Point it at a packaged binary with `$env:STUDYLINE_E2E_EXE="release\win-unpacked\Studyline.exe"`.

</details>

---

## Optional Cloud & Docs

Want shared study groups, live leaderboards, or optional cloud backup? Check [docs/CLOUD.md](docs/CLOUD.md) for Supabase setup — offline mode works completely without it.

- [Pair the optional Chrome and Edge companion](docs/COMPANION.md) for offline session updates. The standalone build has no website blocking.
- [Architecture](docs/ARCHITECTURE.md)
- [Database Reference](docs/DATABASE.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [Implementation & QA Status](TASKS.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
