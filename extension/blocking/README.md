# Focus Guard website blocking

Feature 2 protects top-level HTTP and HTTPS navigations during active study. It leaves subresources, frames, local files and Studyline's isolated allowed-site window alone. YouTube is absent from the eight defaults. An empty list stays empty.

## Connect Feature 1

1. Bundle `browser.ts` in the MV3 worker. Use `evaluateDomain(url, state)` from `index.ts` for policy checks. A full `FocusState` satisfies both entry points. The worker does the redirect, so avoid issuing a second navigation for the same decision.
2. Declare `declarativeNetRequestWithHostAccess`, `storage`, `webRequest` and `alarms`. Grant `http://*/*` and `https://*/*` for user-selected sites, redirects and access to open tab URLs. Expose the intervention HTML as a [web-accessible resource](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest#web-accessible-resources) for those matches. The fixture in [tests/browser.mjs](tests/browser.mjs) shows the manifest fields. The guard uses `storage.session.getKeys()` and `URL.parse()`. Target Chromium 130 or later.
3. Call `createDomainGuard(chrome, 'intervention.html', initialSnapshotPromise, onFailure)` synchronously at worker startup. Supply the packaged HTML path without a query or fragment. Wait for `guard.ready` before reporting protection. Supply the current snapshot on every wake. If the initial read rejects, the guard requests removal of its rules and reports failure.
4. Send current snapshots in revision order via `await guard.update(state)`, including edits, pause, break, resume and session end. Core owns revision checks, timer expiry and disconnect handling. Send an inactive snapshot when protection ends. Use a nonthrowing failure callback to show an error and retry the latest snapshot. A rejected rule update can leave the previous browser policy in effect. Call `await guard.dispose()` when unregistering the module.
5. Reserve [session rule](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest#method-updateSessionRules) IDs 20001 and 20002 for the redirect and temporary permission. Give stricter policies priority above 2. The guard uses the alarm `blocking.revoke` and the key prefix `blocking.context.` in [session storage](https://developer.chrome.com/docs/extensions/reference/api/storage#storage_areas). Keep this storage restricted to trusted extension contexts.

## Connect settings

Import `BlockedSitesSettings` and `createBlockedSitesStore` from `settings.tsx` and bundle its CSS. Use `createBlockedSitesStore(chrome.storage.local)` in the extension, or supply an equivalent device-local adapter. The key is `focusGuard.blockedDomains`. Initialize `domains` with `await store.load()`. In `onSave(next)`, save with `await store.save(next)`, publish the revised snapshot and refresh the controlled prop. Reject on failure so the component offers **Retry**. Choose one owner for this list. Keep the desktop HTTPS allowlist separate.

## Connect Features 5 and 6

The redirect always ends in `#study` to replace any private fragment. Use [onBeforeRedirect](https://developer.chrome.com/docs/extensions/reference/api/webRequest#event-onBeforeRedirect) data only inside the worker. For messages from the packaged intervention, verify the sender's extension ID, exact page URL, top frame and tab. Derive the tab ID from the sender.

Read `await guard.getContext(tabId)` in trusted code. If it returns null, offer return to study without an override. Display only the hostname. Never log, persist or include the destination in page URLs. After Feature 5 approves the exact context, call `await guard.allowTemporary(context, expiresAt)` with a trusted Unix millisecond deadline. Never take the destination, approval or deadline from a web page. A false result means access was refused.

One grant can be active at a time. It covers the original tab and exact origin. Call `await guard.revokeTemporary()` to end it early. Closing the tab, changing the policy or session, or restarting the worker cancels access. Chromium can [delay alarms](https://developer.chrome.com/docs/extensions/reference/api/alarms#method-create). The guard also checks expiry on tab updates.

## Verify independently

Run from the repository root after `npm ci`. Install Playwright Chromium or set `CHROMIUM_PATH` to a Chromium build that supports unpacked extensions. Set `OPENSSL` if Git for Windows OpenSSL is unavailable.

```powershell
npx tsc -p extension/blocking
npx eslint extension/blocking
npx vitest run extension/blocking
node extension/blocking/tests/browser.mjs
```

The fixture creates a temporary unpacked extension and a disposable profile. It maps test hosts to a loopback HTTPS server, generates a PDF and plays a quiet test tone. It writes the settings screenshot to `artifacts/blocking/settings.png`. The test worker, manifest and placeholder page stay out of the production build.
