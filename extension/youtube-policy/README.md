# YouTube lecture policy · Feature 4

This module has no network client, platform credentials, manifest or desktop bridge. The page supplies course rows through normal browsing. Course names are display text only.

## Wiring for Feature 1

1. In a trusted local settings renderer, mount `CourseSettings` from `settings.tsx` with Studyline's base and Patch styles. Pass `onOpen(url)` to open a canonical link in the protected browser and `onChange(items)` to publish `approvals(items)` in FocusState. Initialize from `approvals(loadResources())`. On read failure report the error and supply empty lists. Keep this storage on a single trusted origin, never on youtube.com. Show the empty-list warning before enabling Study Mode. A combined watch/list URL approves just the video. Use the playlist page to approve a course.
2. In the worker, create one `CourseMembership` from `courses.ts`. Call `update(state)` on initial load and every accepted FocusState change. For a course snapshot, verify the sending content script, top frame, current document, session and revision. Call `replace(currentState, sender.url, playlist, ids)` with the browser's sender URL. Broadcast the resulting `evidence()` to matching tabs after changes. Do not accept evidence from page messages or URL parameters. A worker restart clears memory. Reopen the course to rebuild it.
3. Call `evaluateYouTube(url, state, evidence)` from `index.ts` for YouTube document destinations including new tabs, history updates and embedded players. Leave media, scripts, thumbnails, captions and API traffic alone. External destinations remain subject to Feature 2. An allow decision for a playlist permits its document only.
4. Mount `mountYouTubeGuard(document, state, hooks)` from `guard.ts` at document start in the isolated world on desktop, mobile, short-link and privacy-enhanced hosts, including embed frames. Also mount in existing documents when protection starts. Provide synchronous `evidence()` from the latest snapshot plus any current player evidence, and forward `replaceCourse(playlist, ids)` to the worker. Call `update(state)` on evidence, state and override changes, including expiry. Dispose on teardown or session replacement. Recreate after a worker reset to resubmit unchanged rows.
5. Use the same Feature 5 override check for worker decisions and `hasOverride(url, reason)`, scoped to the current session, tab, destination and deadline. In `onDecision(url, decision)`, use the sender tab ID, session ID, URL, reason and `Date.now()` for Feature 6. Clear intervention on allow. Deduplicate across worker and document events, keep the intervention outside the protected URL set and never automatically retry blocked URLs. Feature 3 owns visual cleanup.

## Evidence and limitations

Only indexed watch links inside recognized course rows on an approved playlist page contribute membership. Watch-page queues, search results, arbitrary links and the requested video's list parameter cannot add grants. The collector replaces the full loaded snapshot, including an empty one. A single pending 100 ms scan coalesces playlist mutations. Scroll to load later rows. Reopen or refresh a changed playlist, or approve a missing lecture explicitly. A remote edit is invisible until a fresh snapshot arrives. Virtualized rows can lose approval. Markup changes, mobile variants, consent screens and private courses can prevent collection.

The [YouTube Data API playlistItems endpoint](https://developers.google.com/youtube/v3/docs/playlistItems/list) requires credentials and pagination. The [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference#getPlaylist) exposes a player's current queue, which may be user-supplied. Neither is used as a source of trust. DOM evidence is best effort, not tamper resistant. A watch link alone cannot classify live content or Shorts. The guard also checks player signals and accepts current video ID, live and Short flags. Unknown player transitions, unavailable signals and delayed script injection can allow brief playback. A mismatch blocks until the signals agree. No automatic resume on release.

## Independent checks

Run from the repository root after npm ci.

```sh
npx tsc -p extension/youtube-policy
npx eslint extension/youtube-policy
npm test
node extension/youtube-policy/browser.mjs
```

Set CHROMIUM to an installed executable or install Playwright Chromium. The browser harness intercepts all requests, uses a fresh context, synthetic canvas media and fixture-only storage to simulate snapshot delivery. It writes the settings screenshot under artifacts/screens. It does not load an extension or contact YouTube.

For live checks in a disposable signed-out profile, open [MIT Linear Algebra](https://www.youtube.com/playlist?list=PL221E2BBF13BECF6C), inspect the collected snapshot and try rows 3 and 4. Test an unrelated watch link with the same list parameter, then end study and retry. Check playback time separately from the decision. See TASKS.md for actual results and remaining integration checks.
