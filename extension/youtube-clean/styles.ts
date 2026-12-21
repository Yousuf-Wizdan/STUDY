import type { YouTubeCleanSettings } from './settings'

const home = `
  #studyline-youtube-home {
    display: none;
    box-sizing: border-box;
    width: 100%;
    padding: clamp(40px, 9vh, 96px) 24px;
    color: #241d1e;
    text-align: center;
    font: 500 16px/1.5 Nunito, "Segoe UI", sans-serif;
  }
  ytd-browse[page-subtype="home"]:not([hidden]) > #studyline-youtube-home {
    display: block;
  }
  #studyline-youtube-home h1 { font: 750 clamp(26px, 4vw, 36px)/1.25 Nunito, "Segoe UI", sans-serif; }
  #studyline-youtube-home p { margin: 8px 0 0; }
  #studyline-youtube-home button {
    font: inherit;
    font-weight: 700;
    margin-top: 24px;
    padding: 10px 20px;
    border: 2px solid #241d1e;
    border-radius: 20px;
    box-shadow: 0 3px #241d1e;
    background: #b51f2e;
    color: white;
    cursor: pointer;
  }
  #studyline-youtube-home button:focus-visible { outline: 2px solid #b51f2e; outline-offset: 4px; }
  html[dark] #studyline-youtube-home { color: #f5f5f3; }
  html[dark] #studyline-youtube-home button { background: #ee4148; color: #191a1c; border-color: #191a1c; }
  html[dark] #studyline-youtube-home button:focus-visible { outline-color: #ee4148; }
`

function layout(hideLiveChat: boolean) {
  return `
  ytd-watch-flexy:not([theater], [fullscreen], [show-playlist], [panel-expanded])
    > #columns:not(:has(#secondary :is(
      ytd-playlist-panel-renderer:not([hidden]),
      ${hideLiveChat ? '' : 'ytd-live-chat-frame:not([hidden]),'}
      [visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"],
      #player-ads img, #player-ads iframe, ytd-ad-slot-renderer
    ))) {
      flex-direction: column !important;
      align-items: center !important;
      gap: 0 !important;
      overflow-x: clip !important;

      > #primary, > #secondary {
        box-sizing: border-box !important;
        flex: none !important;
        width: 100% !important;
        max-width: min(1280px, 160vh) !important;
        margin-inline: auto !important;
        padding-inline: clamp(8px, 2vw, 24px) !important;
      }
  }
`
}

const ads = 'ytd-ad-slot-renderer, ytd-display-ad-renderer, ytd-promoted-video-renderer, #player-ads'
const guideEntry = ':is(ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer)'
const videoCards = `:is(
  ytd-compact-video-renderer, ytd-compact-playlist-renderer, ytd-compact-radio-renderer,
  ytd-compact-autoplay-renderer, ytd-video-renderer, yt-lockup-view-model,
  ytd-chip-cloud-renderer, ytd-feed-filter-chip-bar-renderer
)`

export function studyStyles(settings: YouTubeCleanSettings) {
  const hide = [
    'ytd-notification-topbar-button-renderer',
    `${guideEntry}:has(a:is([href^="/feed/trending"], [href^="/feed/explore"], [title="Explore"], [title="Trending"]))`,
    // The desktop Explore group has no link of its own. Match Storefront and YouTube Live together.
    'ytd-guide-section-renderer:has(a[href^="/feed/storefront"]):has(a[href="/channel/UC4R8DWoMoI7CAwX8_LjQHig"]):not(:has(a[href="/"]))',
  ]
  if (settings.hideRecommendations) hide.push(
    `ytd-browse[page-subtype="home"] :is(
      ytd-rich-item-renderer, ytd-rich-section-renderer, ytd-rich-grid-row,
      ytd-video-renderer, ytd-shelf-renderer
    ):not(:has(${ads}))`,
    'ytd-browse[page-subtype="home"] :is(ytd-feed-filter-chip-bar-renderer, ytd-continuation-item-renderer)',
    `ytd-watch-flexy :is(#related, ytd-watch-next-secondary-results-renderer, #below)
      ${videoCards}:not(:is(${ads}, #description, ytd-playlist-panel-renderer) *)`,
    'ytd-watch-flexy #related :is(#related-header, #related-skeleton, ytd-continuation-item-renderer)',
    `ytd-watch-flexy :is(ytd-rich-shelf-renderer:not([is-shorts]), ytd-shelf-renderer):not(:has(${ads}), #description *)`,
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-watch-next"]',
    '#movie_player:not(.ad-showing) :is(.ytp-suggestion-set, .ytp-pause-overlay)',
  )
  if (settings.hideShorts) hide.push(
    'ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts], ytm-shorts-lockup-view-model',
    `${guideEntry}:has(a:is([href^="/shorts"], [title="Shorts"], [aria-label="Shorts"]))`,
    `ytd-rich-item-renderer:has(a[href^="/shorts"]):not(:has(${ads}))`,
  )
  if (settings.hideComments) hide.push(
    'ytd-watch-flexy :is(#comments, ytd-comments, ytd-comments-entry-point-header-renderer)',
    'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]',
  )
  if (settings.hideLiveChat) hide.push(
    'ytd-watch-flexy :is(#chat-container, ytd-live-chat-frame, ytd-live-chat-replay-continuation)',
  )
  if (settings.hideEndScreenSuggestions) hide.push(
    '#movie_player:not(.ad-showing) :is(.ytp-videowall-still, .ytp-endscreen-content, .ytp-upnext, .ytp-ce-video, .ytp-ce-playlist)',
    '#movie_player:not(.ad-showing) .ytp-autonav-endscreen-upnext-container:not(:has(.ytp-autonav-endscreen-upnext-cancel-button))',
    '#movie_player:not(.ad-showing) :is(.ytp-autonav-endscreen-upnext-thumbnail, .ytp-autonav-endscreen-upnext-info, .ytp-autonav-endscreen-upnext-play-button)',
  )
  const clean = settings.cleanLectureLayout && settings.hideRecommendations
  return [
    hide.join(',\n') + ' { display: none !important; }',
    settings.hideRecommendations ? home : '',
    clean ? layout(settings.hideLiveChat) : '',
  ].join('\n')
}
