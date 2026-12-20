# YouTube Study Mode

## Feature 1 integration

Bundle `index.ts` into the Manifest V3 content script for the top frame of `https://www.youtube.com/*` and `https://youtube.com/*`. Run at `document_idle` in the isolated world. Include all paths so navigation from a search result to a lecture works without a reload.

Call `mountYouTubeClean(document, state)` on the initial snapshot and whenever protection or preferences change. The shared `FocusState` satisfies the local input type. The module reads only `active`, `phase` and `youtubeStudyMode`. It applies styles only during active study with Study Mode on. A new call replaces the previous mount for that document.

The optional third argument connects local preferences and the current lecture.

```ts
const cleanup = mountYouTubeClean(document, state, {
  settings: savedYouTubePreferences,
  returnToLecture: openCurrentLecture,
})
```

- Use `youtubeCleanSettings` for labels and `defaultYouTubeCleanSettings` for initial values. Pass a partial Boolean map. All six options default to on. Core owns local storage and the settings UI.
- Supply `returnToLecture` only when core has a lecture to reopen. The callback takes no arguments, returns a promise and must honor the current access policy. Reject on failure to offer a retry. Without a callback the home message has no button.
- Call `cleanup()` on teardown or when core releases protection after a disconnect. It is safe to call twice or after a newer mount. Keep the same mount during ordinary YouTube navigation.

This module does not decide video access or change autoplay preferences. Feature 4 owns access decisions. YouTube can change its markup. Unknown elements remain visible. The mobile site and embedded players are outside this desktop integration.

## Independent verification

Run these commands from the repository root after `npm ci`. The two browser commands require installed Chrome and Edge. Playwright launches fresh profiles, serves a local fixture for all requests and runs the bundled module. The isolated-world check uses Chromium's debugging protocol. The tests do not load the companion manifest or connect to Electron.

```sh
npx tsc --ignoreConfig --noEmit --strict --target es2023 --module esnext --moduleResolution bundler --skipLibCheck extension/youtube-clean/index.ts
npx eslint extension/youtube-clean
node extension/youtube-clean/tests/browser.mjs chrome
node extension/youtube-clean/tests/browser.mjs msedge
```

The [before](screenshots/before.png) and [after](screenshots/after.png) screenshots show the same paused frame of [3Blue1Brown's Vectors lecture](https://www.youtube.com/watch?v=fNk_zzaMoSs&t=152s) in an incognito session.
