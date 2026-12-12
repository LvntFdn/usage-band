import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionContextUsage, SessionRateLimit } from 'claude-code'

import type { LimitSnap, UsageSnap } from '../types'
import { ringSvg } from './svg'

const snapAtom = atom({ plugin: 'usage-band', key: 'snap' } as const, null)
const nowAtom = atom({ plugin: 'usage-band', key: 'now' } as const, 0)

const THRESHOLD = 85
const HOT = '#fb7185'
const COLORS: Record<string, string> = {
  context: '#c4b5fd',
  five_hour: '#93c5fd',
  seven_day: '#fcd34d',
  other: '#5eead4',
}

type Metric = { key: string; name: string; short: string; pct: number | null; detail: string }

function toSnap(context: SessionContextUsage, limits: readonly SessionRateLimit[]): UsageSnap {
  return {
    ctxPct: context.percent,
    ctxTokens: context.tokens,
    ctxWindow: context.window,
    limits: limits.map(l => ({ kind: l.kind, pct: l.percentUsed, resetsAt: l.resetsAt })),
  }
}

function tokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1000) return `${Math.round(n / 1000)}k`
  return String(n)
}

function left(resetsAt: string | undefined, now: number): string {
  if (!resetsAt || !now) return ''
  const ms = Date.parse(resetsAt) - now
  if (!Number.isFinite(ms)) return ''
  const mins = Math.max(0, Math.ceil(ms / 60_000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  if (d > 0) return `${d}g ${h}s`
  if (h > 0) return `${h}s ${m}d`
  return `${m}d`
}

function names(kind: string): [string, string] {
  if (kind === 'five_hour') return ['5 saat', '5s']
  if (kind === 'seven_day') return ['Haftalık', 'Hft']
  if (kind.startsWith('seven_day_')) return [`Haftalık ${kind.slice(10)}`, 'Hft']
  if (kind === 'spend_limit') return ['Harcama', '$']
  return [kind, kind.slice(0, 3)]
}

function colorOf(key: string): string {
  if (key.startsWith('seven_day')) return COLORS.seven_day ?? HOT
  return COLORS[key] ?? COLORS.other ?? HOT
}

// A terminal stand-in for the ring: a pie glyph by fill.
function pie(pct: number | null): string {
  const p = pct ?? 0
  if (p >= 88) return '●'
  if (p >= 63) return '◕'
  if (p >= 38) return '◑'
  if (p >= 13) return '◔'
  return '○'
}

// Writes only what changed, so the row redraws (and its rings restart) only
// when a figure or the minute on a countdown moves.
async function store($: EngineInterface, next: UsageSnap): Promise<void> {
  const prev = await read($, snapAtom)
  if (JSON.stringify(prev) !== JSON.stringify(next)) {
    await update($, snapAtom, () => next)
  }
  const minute = Math.floor((await $.clock.now()) / 60_000) * 60_000
  if ((await read($, nowAtom)) !== minute) {
    await update($, nowAtom, () => minute)
  }
}

async function refresh($: EngineInterface): Promise<void> {
  const u = await $.session.usage()
  await store($, toSnap(u.context, u.rateLimits))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($)
    // The plain usage call is free: poll it so the row moves mid-turn too.
    $.clock.every(2_000, () => {
      void refresh($).catch(() => undefined)
    })

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await store($, toSnap(e.context, e.rateLimits))

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const snap = await read($, snapAtom)

    if (e.props.hasSurvey || snap === null) {
      return next(e)
    }

    const now = await read($, nowAtom)
    const { Box, Text, Svg } = $.ui.resolve(e)
    const cols = e.props.bodyColumns
    const isDesktop = e.surface === 'desktop'

    const metrics: Metric[] = [
      {
        key: 'context',
        name: 'Context',
        short: 'Ctx',
        pct: snap.ctxPct ?? null,
        detail: snap.ctxTokens === undefined ? '' : tokens(snap.ctxTokens),
      },
      ...snap.limits.slice(0, 2).map((l: LimitSnap) => {
        const [name, short] = names(l.kind)
        return { key: l.kind, name, short, pct: l.pct, detail: left(l.resetsAt, now) }
      }),
    ]

    // Responsive: drop the details first, then shorten the names.
    const showDetail = cols >= 72
    const showName = cols >= 44
    const gap = cols >= 90 ? 4 : 2

    const item = (m: Metric, i: number) => {
      const hot = (m.pct ?? 0) >= THRESHOLD
      const color = hot ? HOT : colorOf(m.key)
      const pct = m.pct === null ? '—' : `${Math.round(m.pct)}%`
      return (
        <Box key={m.key} flexDirection="row" alignItems="center" gap={1}>
          {isDesktop ? (
            <Svg source={ringSvg(m.pct, colorOf(m.key), hot, i * 0.45)} alt={`${m.name} ${pct}`} width={16} height={16} />
          ) : (
            <Text color={color}>{pie(m.pct)}</Text>
          )}
          <Text>
            <Text dimColor>{showName ? `${m.name} ` : `${m.short} `}</Text>
            <Text bold color={color}>
              {pct}
            </Text>
            {showDetail && m.detail ? <Text dimColor>{` · ${m.detail}`}</Text> : null}
          </Text>
        </Box>
      )
    }

    return (
      <Box flexDirection="row" justifyContent="flex-start" alignItems="center" gap={gap} paddingX={1}>
        {metrics.map(item)}
      </Box>
    )
  })
}
