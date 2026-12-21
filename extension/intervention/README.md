# Focus Guard · Feature 6

## Feature 1 integration

1. Bundle `index.ts` for a dedicated extension page. Include the emitted stylesheet, bundled Nunito WOFF2, its existing OFL notice and the Peter Parker illustration. Use local assets and a viewport meta tag. Keep the blocked URL out of the page URL. Resolve a trusted block context by tab ID through the bridge.
2. Call `mountIntervention(root, context, state, actions)` with a current snapshot. Call the returned disposer before remounting on material state or connection changes and on page teardown. Avoid remounting for clock ticks. The local types accept the shared contract structurally. Supply optional `actions.connected`, `resource` (lecture, study or missing), and `elapsedMs` at mount for a running stopwatch. The shared state alone cannot identify a disconnect or the current resource.
3. Bind `returnToStudy` to a worker-side `createReturnAdapter(context, ports)`. Retain one adapter per intervention across rerenders. Pass the browser tabs and windows APIs with access to tab URLs, a desktop focus callback, and synchronous getters over trusted current state. Have `resource()` return the approved HTTPS lecture or document URL and optional preferred tab ID, or null for missing, disconnected, expired or mismatched sessions. Have `approved(url)` recheck the current domain and YouTube policies and resource approval. Never derive approval from the attempted address. Existing tabs are activated without navigation. A missing target gets one creation attempt per adapter. Other cases use `focusStudyline()`. Local PDFs should return through Studyline. Reject the callback if the app is unavailable.
4. Keep one `createLaterList()` per session. Bind `saveForLater` to `() => later.save(context.url)` and clear on session end or switch. The screen handles confirmation and return. The in-memory list drops credentials, query strings and fragments, retaining only a validated YouTube video ID for watch links. Signed or query-based links can lose specificity. Worker eviction can clear the list early. No durable history is written.
5. Bind `requestUnlock()` to start Feature 5 and resolve when the request is accepted. The optional `unlock` port subscribes to its view updates. Map controller states to `UnlockView`, emit null to close, and forward `submit(kind, reason?)` and `cancel()`. In particular, a deep submission requests emergency confirmation. Only the controller can authorize access, advance countdowns, exit protection or navigate. Escape cancels the dialog. Reject failed actions to show retry guidance.

## Independent checks

Run from the repository root with dependencies installed and a Playwright Chromium binary available. Set `CHROMIUM` to a system Chromium executable if needed.

```sh
npx tsc -p extension/intervention
npx eslint extension/intervention
npm test
node extension/intervention/tests/browser.mjs
```

The browser test builds a local file harness and five screenshots in ignored `artifacts/intervention/`. It uses isolated offline browser contexts, simulated controller events, and actual Chromium tabs with a synthetic media file. Playwright stands in for extension APIs. Installed Chrome and Edge, native window activation, the desktop bridge, actual blocking redirects and Feature 5 authorization still need integration coverage.
