# Studyline

Studyline is an offline Windows study timer, planner, and exam tracker. Start a subject in **Today** or **Study Timer**. Use the floating timer while working in another app. Create study blocks in **Planner**, then review recorded time in **Analytics**.

## Install on Windows

Run `Studyline-Setup-0.1.2.exe` from the release directory and follow the installer. You can also run `Studyline-Portable-0.1.2.exe`. Both use the Studyline profile under your Windows roaming application data folder.

The build is unsigned. Packaging and verification status appears in [TASKS.md](TASKS.md).

## Choose your study space

Open the palette button in the top left of the timer to choose **Moonlit campsite**, **Sunny meadow**, or **Rainy study nook**. Studyline remembers your choice across restarts. Until you choose a scene, the artwork follows your theme.

Use the sun or moon in the title bar to switch between Light and Dark. **Settings → Appearance** also offers OLED, System and accent colors. Select **Mochi** for apricot controls in Dark and teal controls in Light. Existing profiles keep their saved accent.

## Start studying

1. Open **Study Timer** and add a subject, or choose the GATE subject list.
2. Select the play button beside a subject. Use **Pause** while away and **Finish** when done.
3. Open **Mini timer** to keep the timer above your study materials.
4. Add a planned block and assign a subject. Use the play button beside the block to track actual time against the task.
5. Open **Settings → Data** to export your records. Use SQLite or JSON for a backup and CSV for session analysis.

| Shortcut | Action |
| --- | --- |
| Ctrl+Shift+Space | Start, pause, or resume |
| Ctrl+Shift+T | Toggle floating timer |
| Ctrl+Shift+Y | Show or hide Studyline |
| Ctrl+Shift+F | Toggle full-screen focus |
| Ctrl+K | Search pages, subjects, and tasks |
| Esc | Exit focus or dismiss a dialog |

## Develop and package

Use Windows x64 and Node.js 22.12 or newer.

```powershell
npm ci
npm run dev
npm run check
npm run lint
npm test
npm run test:e2e
npm run build
npm run package:win
```

The Windows build writes to `release/`. The Electron end-to-end test uses a temporary profile and writes screenshots under `artifacts/screens/`. You can point it at an unpacked packaged executable through `STUDYLINE_E2E_EXE`.

## Optional cloud

See [Supabase setup](docs/CLOUD.md) for independent study groups, shared rankings, and personal cloud backups. Offline use requires no configuration.

See the [architecture](docs/ARCHITECTURE.md), [database reference](docs/DATABASE.md), [design system](docs/DESIGN_SYSTEM.md), and [known limitations](docs/KNOWN_LIMITATIONS.md).
