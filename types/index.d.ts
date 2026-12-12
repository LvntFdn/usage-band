export type LimitSnap = { kind: string; pct: number; resetsAt?: string }

export type UsageSnap = {
  ctxPct?: number
  ctxTokens?: number
  ctxWindow: number
  limits: LimitSnap[]
}

declare module 'claude-code' {
  interface PluginState {
    'usage-band': { snap: UsageSnap | null; now: number }
  }
}
