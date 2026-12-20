export const youtubeCleanSettings = {
  hideRecommendations: 'Hide recommendations',
  hideComments: 'Hide comments',
  hideShorts: 'Hide Shorts',
  hideLiveChat: 'Hide live chat',
  hideEndScreenSuggestions: 'Hide end-screen suggestions',
  cleanLectureLayout: 'Clean lecture layout',
} as const

export type YouTubeCleanSettings = Record<keyof typeof youtubeCleanSettings, boolean>

export const defaultYouTubeCleanSettings: Readonly<YouTubeCleanSettings> = Object.freeze({
  hideRecommendations: true,
  hideComments: true,
  hideShorts: true,
  hideLiveChat: true,
  hideEndScreenSuggestions: true,
  cleanLectureLayout: true,
})
