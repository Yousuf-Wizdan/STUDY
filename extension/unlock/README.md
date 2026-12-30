# Focus Guard · Feature 5

This module has no registration side effects. The controller runs in the trusted MV3 worker. The optional panel runs in an extension document. Both accept structural subsets of Feature 1's types. Use an existing FocusState and BlockContext directly.

## Feature 1 wiring

Bundle `index.ts` with the project's existing Zod dependency. Include `unlock.css` and the local Manrope face in the intervention page. Request storage and alarms permissions in the central manifest. Create one controller per worker so simultaneous tabs use the same write queue.

```ts
const alarm = 'studyline.unlock.expiry'
const controller = createUnlockController({
  storage: chrome.storage.session,
  state: () => currentSnapshot,
  async schedule(when) {
    if (when === null) await chrome.alarms.clear(alarm)
    else await chrome.alarms.create(alarm, { when })
  },
  recheck: evaluateCurrentTab,
  exitProtection: requestConfirmedDesktopExit
})
```

- Register the alarm listener synchronously at worker startup. For the named alarm, await snapshot hydration and call `controller.reconcile()`. Reconcile on worker wake, every accepted state transition, disconnect and reconnect. Hydration in progress is distinct from a confirmed disconnect. Expose null on disconnect and clear outstanding exceptions. Protect access only during active study. Reject stale revisions in the bridge.
- Use Unix milliseconds. The clock defaults to Date.now. Each read checks the stored start and deadline. Alarms can arrive late after device sleep. Recheck open tabs on wake, navigation, redirects, SPA changes and player transitions. On an alarm or storage failure re-evaluate affected tabs against the base policies and retry reconciliation. A failed exception check returns false.
- `recheck(tabId)` must apply the current policy to the current page, including stopping playback or showing the intervention if still blocked. Ignore closed tabs. Call `revoke(tabId)` on tab removal or when leaving the approved destination. Preserve the record on intervention display, refresh and remount. `revoke()` clears all requests and exceptions. Invalidate the snapshot before calling `endSession()` on completion. Clear obsolete alarms at browser startup. Browser restart discards session storage.
- Validate privileged messages and derive the live context from the sender tab and the worker's block record. Do not accept arbitrary destinations, session IDs or emergency actions from web pages. Keep storage restricted to trusted contexts. A reason is validated in memory. Exclude it from logs, message history and storage.
- `exitProtection(sessionId)` must acknowledge a deliberate session-wide exit, update the authoritative snapshot and refresh all tabs. Return false if refused. The panel only resumes on success. No OS controls, timing data or blocklists are changed by this module.

## Policy adapters

Only consult an exception after a block decision. Await the result every time. Feature 2 calls `allowsDomain(context)` for a blocked domain. Ordinary origins match scheme, host and port exactly. Feature 4 calls `allowsVideo(context, evidence.videoId)` for an identified video. Watch, short-link, embed, Shorts and live URLs share the individual video ID. Ambiguous or missing video IDs do not qualify. Use `hasException(context)` for an exact YouTube feed page. Always reassess the next video, even within the same playlist.

## Feature 6 panel

Have `requestUnlock()` mount `mountUnlock(root, context, client, { returnToStudy, resumeDestination })` and retain its cleanup callback. Supply a worker RPC proxy for the methods below. Remount on context or protection changes. Cleanup removes the panel and pending tick without cancelling the request. Resume through normal policy evaluation. The panel owns the primary return action while visible.

| Client method | Result |
| --- | --- |
| `read(context)` | Current status, level, availability and remaining milliseconds. No new request. |
| `start(context, displayedLevel)` | Gentle grants five minutes immediately. Strict starts a 30-second wait. Repeating does not extend a grant or reset a wait. |
| `cancel(context)` | Cancels the wait or reason step. Use revoke for an existing grant. |
| `submitReason(context, text)` | Strict grants up to five minutes only after the wait and a nonblank reason of at most 160 characters. |
| `emergencyExit(context, 'end-protection')` | Boolean desktop acknowledgement after a separate confirmation in Deep Focus. |

States are blocked, waiting, awaiting-reason, temporarily-allowed, expired and cancelled. Each tab has one current destination. A shorter study interval caps access. A level or session change invalidates prior requests.

## Independent checks

Run from the repository root.

```sh
npx tsc -p extension/unlock
npx eslint extension/unlock
npx vitest run extension/unlock
node extension/unlock/browser.mjs --expiry
```

Set CHROMIUM to an installed Chromium executable if Playwright's browser is unavailable. The offline harness creates and removes a disposable profile and writes four screenshots under `screens/`. Omit `--expiry` to skip the additional five-minute wait. It uses page session storage, a one-shot timeout and local callbacks to exercise the API. Native MV3 wake-up, the desktop bridge, live policy enforcement and Edge still require integrated testing.
