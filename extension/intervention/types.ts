// Structural subset consumed by this feature until the shared types are available.
export type Session = {
  active: boolean
  sessionId: string | null
  phase: 'idle' | 'study' | 'paused' | 'break'
  protection: 'gentle' | 'strict' | 'deep'
  subject: string
  task: string
  endsAt: number | null
}
export type Context = {
  sessionId: string
  url: string
  tabId: number
  createdAt: number
  reason: 'blocked-domain' | 'youtube-unapproved' | 'youtube-shorts' | 'youtube-live' | 'youtube-feed'
}

export type UnlockView =
  | { kind: 'gentle' | 'reason' | 'confirm' | 'deep' | 'emergency' }
  | { kind: 'countdown'; seconds: number }

export type InterventionActions = {
  returnToStudy(): Promise<void>
  saveForLater(): Promise<void>
  requestUnlock(): Promise<void>
  connected?: boolean
  resource?: 'lecture' | 'study' | 'missing'
  elapsedMs?: number
  unlock?: {
    subscribe(render: (view: UnlockView | null) => void): () => void
    submit(kind: UnlockView['kind'], reason?: string): Promise<void>
    cancel(): void
  }
}
