# Studyline Companion for Windows

The extension follows your local timer in Chrome and Microsoft Edge and enforces Focus Guard: blocked sites, YouTube study policy, Study Mode cleanup, intentional unlock delays and the return-to-study page. The popup shows **On** or **Off** for browser protection alongside the protection level. All decisions stay inside the browser; the desktop only supplies the authoritative session state.

## Build and pair

1. Start Studyline and extract the [extension ZIP](https://github.com/Yousuf-Wizdan/STUDY/releases/latest) into a permanent folder. For a source build, run `npm ci` and `npm run dev` and use the generated `dist/extension` folder.
2. In Chrome, open `chrome://extensions`. In Edge, open `edge://extensions`. Enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`. The extension requires Chromium 130 or later.
3. In Studyline, open **Settings → Distractions → Browser protection**. Enable browser protection. Under **Connect Chrome or Edge**, choose **Show pairing key**. Copy the entire private key.
4. Open the Studyline popup, paste the key and choose **Connect**. Hide the desktop key. Repeat for each browser profile you want to pair. Keep the key private. Anyone with it and local access can read your session and bring Studyline to the foreground.
5. Start a session. Check the subject, linked task and phase. Timed intervals show time remaining. **Open Studyline** restores the running desktop app, including from the tray. Start a closed app from Windows.

<p align="center">
  <img src="screenshots/companion-connect.png" alt="The disconnected popup asks for a private pairing key." width="352" />
  <img src="screenshots/companion-study.png" alt="The connected popup shows the current task, remaining time, and protection level." width="352" />
</p>

### Approve a YouTube lecture or playlist

In **Browser protection → Approved lectures and playlists**, paste a video link for a single lecture or a playlist page link for a course. A watch link with a playlist parameter approves only the video. Enable **YouTube Study Mode** after adding your resources. An empty list blocks all YouTube pages during study.

Open the approved playlist in the paired browser and scroll until the lectures you need have loaded. If a lecture is missing, refresh the playlist or approve its video link separately.

### Use Windows app limits

When starting app limits, choose a connected browser for that interval if you want it to stay open. The default uses only your saved app list. The temporary exception stops when the browser disconnects and resumes when it reconnects during the same interval. It never adds an executable to the saved list.

Windows works by executable name. This allows every tab and profile of the chosen browser, including unpaired ones. A permanent entry such as `chrome.exe` or `msedge.exe` in your list applies even after disconnection. The separate foreground monitor can still pause the timer when limits are off. Use **Open allowed site** for an isolated window restricted to your listed HTTPS origins.

![Browser protection settings](screenshots/companion-settings.png)

### Troubleshooting

- **Disconnected**. Keep the app running and protection enabled. Click **Retry connection** or allow about a minute for the next alarm. A sleeping browser can delay alarms. A desktop restart after a crash shows **Paused** until you resolve the interruption in Studyline.
- **Local port unavailable**. Close the competing instance or free TCP port 49723. Restart Studyline. No firewall opening or administrator privileges are needed.
- **Pairing fails**. Check that the extension ID is `fieiliejaohjmffbhikigngoicbdellk`. Rebuild and reload it. If the key cannot be recovered or has been shared, disable browser protection and enable it again. This revokes all previous pairings. Pair each profile again. **Forget this desktop** removes the key and retry alarm from one profile.
- **Missing or disabled extension**. Keep the unpacked folder in place and Developer mode enabled. Click **Reload** after rebuilding. Developer installs have no automatic store updates. Managed devices can prevent installation. Users can disable or remove the extension. Incognito is excluded.

## Connection and privacy

The desktop opens a WebSocket listener only after opt-in, bound to `127.0.0.1:49723`. Native Messaging requires an installed helper and registry registration on Windows for [Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) and [Edge](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/native-messaging). Loopback also supports portable and development builds without that installation.

- The server checks the exact Host, path and unpacked extension Origin. The manifest public key stabilizes the ID. It is public, so authentication also requires a random 256-bit pairing key. The server sends a fresh challenge. The worker proves possession with HMAC-SHA-256 over the challenge and a fresh client nonce. The desktop encrypts each snapshot with AES-256-GCM and binds it to both nonces. The worker accepts only authenticated, schema-valid snapshots with increasing revisions on that connection. A new handshake resets the revision scope.
- A paired browser can open Studyline or request an emergency exit from browser protection for the active session. No arbitrary IPC, command execution, browsing history, URLs or tab IDs pass to Electron. Session names, task names and policy lists travel to paired browsers. Preferences and the [safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage)-encrypted desktop key live in SQLite app state, separate from synced settings and JSON exports. Protect full SQLite backups.
- The extension uses `storage` for the profile key and `alarms` for reconnection. Focus Guard also needs HTTP and HTTPS site access to check destinations, redirect blocked pages and apply YouTube controls. [Local storage](https://developer.chrome.com/docs/extensions/reference/api/storage) is restricted to trusted extension contexts. It is not a password vault. This design trusts the Windows account, the extension code and each paired browser profile. It does not protect against malware running as the same user.
- The worker keeps just the latest update in memory. Electron pushes changes through the existing timer publisher and refreshes connected clients every 20 seconds, within Chrome's [worker activity window](https://developer.chrome.com/docs/extensions/how-to/web-platform/websockets). Disconnect clears restrictions immediately. A silent link expires after 45 seconds. Timed sessions stop applying at the deadline even before the next message. No timer polls websites.
- Browser startup, worker wake, popup access and a one-minute alarm restore a paired connection. A suspended worker starts empty.

## Module registration

`extension/core/worker.ts` registers every module from `extension/core/registry.ts`. `extension/core/runtime.ts` owns one runtime per service worker: it hydrates state from the bridge, updates Feature 2's declarative rules, holds Feature 4's course membership, consults Feature 5 before any block decision, and routes Feature 6's actions. The bundled `content.js` mounts Features 3 and 4 in YouTube documents; `intervention.html` mounts Feature 6.

| Feature | Live integration |
| --- | --- |
| 2 | `evaluateDomain` plus `createDomainGuard` install session rules 20001/20002. The guard stores an exact, trusted context and grants one temporary origin exception with rule priority 2. |
| 3 | `mountYouTubeClean` receives the clean-view preferences from the bridge and is disposed on pause, expiry or disconnect. Return-to-lecture uses the worker's approved-resource tracker. |
| 4 | `evaluateYouTube` runs on document navigations and in the page guard. Course evidence comes only from trusted playlist content scripts; a copied `list` parameter cannot grant access. |
| 5 | `createUnlockController` serializes requests, arms the expiry alarm, reconciles on wake and checks exceptions before every block. Deep Focus emergency exit is acknowledged by the desktop for the current session only. |
| 6 | `mountIntervention` runs on the packaged page. Return reuses an approved tab or opens the tracked resource; save-for-later is session-local; unlock dialogs come from the controller. |

Desktop settings in **Settings → Distractions → Browser protection** own the blocklist, approvals, protection level and clean-view preferences. Lists are saved through the existing validated local command; the extension never writes them itself. The manifest grants `alarms`, `storage`, `declarativeNetRequestWithHostAccess`, `webRequest` and all HTTP/HTTPS host access so the worker can redirect top-level navigations and read open tab URLs. `intervention.html` is a web-accessible resource. Incognito stays excluded.

## Verify locally

Run `npm run check`, `npm run lint` and `npm test`. Install the Playwright browser with `npx playwright install chromium`. Run `npm run test:companion` with port 49723 free. It builds both applications and uses temporary Electron and Chromium profiles. Screenshots go to `artifacts/companion`. Run `node tests/desktop.mjs` and `node tests/focus.mjs` separately on an idle Windows desktop after building.
