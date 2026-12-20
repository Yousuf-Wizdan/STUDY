# Studyline Companion for Windows

The standalone extension shows your local timer in Chrome and Microsoft Edge. The popup says **Timer only · no blocking** until the policy modules are integrated. A connected browser can still open any website in this build.

## Build and pair

1. Run `npm ci` and `npm run build` in the repository on Windows. Run `npm run dev` to launch the desktop build. For extension-only edits, run `npm run build:extension`.
2. In Chrome, open `chrome://extensions`. In Edge, open `edge://extensions`. Enable **Developer mode**, choose **Load unpacked**, and select `dist/extension`. Use a current Chromium browser, version 120 or later.
3. In Studyline, open **Settings → Distractions → Browser protection**. Enable browser protection. Under **Connect Chrome or Edge**, choose **Show pairing key**. Copy the entire private key.
4. Open the Studyline popup, paste the key and choose **Connect**. Hide the desktop key. Repeat for each browser profile you want to pair. Keep the key private. Anyone with it and local access can read your session and bring Studyline to the foreground.
5. Start a session. Check the subject, linked task and phase. Timed intervals show time remaining. **Open Studyline** restores the running desktop app, including from the tray. Start a closed app from Windows.

![Connect the companion](screenshots/companion-connect.png)
![Paired study session](screenshots/companion-study.png)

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
- The only authenticated browser command is the fixed `open` action. No arbitrary IPC, command execution, browsing history, URLs or tab IDs pass to Electron. Session names, task names and policy lists travel to paired browsers. Preferences and the [safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage)-encrypted desktop key live in SQLite app state, separate from synced settings and JSON exports. Protect full SQLite backups.
- The extension needs only `storage` for the profile key and `alarms` for reconnection. [Local storage](https://developer.chrome.com/docs/extensions/reference/api/storage) is restricted to trusted extension contexts. It is not a password vault. This design trusts the Windows account, the extension code and each paired browser profile. It does not protect against malware running as the same user.
- The worker keeps just the latest update in memory. Electron pushes changes through the existing timer publisher and refreshes connected clients every 20 seconds, within Chrome's [worker activity window](https://developer.chrome.com/docs/extensions/how-to/web-platform/websockets). Disconnect clears restrictions immediately. A silent link expires after 45 seconds. Timed sessions stop applying at the deadline even before the next message. No timer polls websites.
- Browser startup, worker wake, popup access and a one-minute alarm restore a paired connection. A suspended worker starts empty. The standalone manifest requests no page or tab permissions. It injects no scripts and makes no external requests.

## Register the other Focus Guard modules

Keep imports static. The Feature 1 integrator owns the manifest, build entries and `extension/core/registry.ts`. Import the shared types from `extension/core/contract.ts`. Empty registration is supported. Add permissions only when enabling the relevant module.

| Feature | Integration |
| --- | --- |
| 2 | Import `evaluateDomain` from `../blocking` into `modules`. Register a browser-local `onBlock(context, state)` handler with it. Grant the minimum URL visibility required for the selected domains. The worker evaluates existing tabs on study activation and observes URL changes. |
| 3 | Register `mountYouTubeClean` from `../youtube-clean`. Add the built `content.js` to the manifest for the required YouTube HTTPS hosts only. The content bootstrap owns cleanup on pause, expiry or disconnect. |
| 4 | Register `evaluateYouTube` from `../youtube-policy`. Supply verified `YouTubeEvidence` to `dispatchNavigation` in the browser. A domain block takes precedence. YouTube evaluation requires YouTube Study Mode. |
| 5 | Register `createUnlockController` from `../unlock`. Supply its dependency and controller types to `Modules`. Instantiate it in the worker and connect the intervention's unlock action to it. |
| 6 | Register `mountIntervention` from `../intervention`. Wire the block handler to an extension-owned view. Supply the current context, state and `InterventionActions`. Dispose the view on release. Keep URLs and tab context inside the browser. |

Add each desktop settings component to `featurePanels` in `src/renderer/browser-protection.tsx`. Components receive `settings` and `change(patch)`. The existing local command validates and saves the bounded domain and approval lists, protection level and YouTube preference. Update the capability copy when enabling modules. Test navigation, tab changes, evidence, teardown and reconnect with the actual modules before releasing. The current callbacks provide integration points only.

## Verify locally

Run `npm run check`, `npm run lint` and `npm test`. Install the Playwright browser with `npx playwright install chromium`. Run `npm run test:companion` with port 49723 free. It builds both applications and uses temporary Electron and Chromium profiles. Screenshots go to `artifacts/companion`. Run `node tests/desktop.mjs` and `node tests/focus.mjs` separately on an idle Windows desktop after building.
