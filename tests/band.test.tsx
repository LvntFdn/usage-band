import { expect, mock, test } from 'claude-code/testing'

const band = (bodyColumns: number) =>
  ({
    plugin: 'usage-band',
    component: 'AbovePrompt',
    props: {
      hasSurvey: false,
      isCollapsed: false,
      isWorking: false,
      maxRows: 30,
      bodyColumns,
      scroll: { offset: 0, bodyRows: 30 },
      view: {},
    },
  }) as const

const NOW = Date.parse('2026-12-10T00:00:00Z')

test('one row of three metrics, responsive, on every surface', async ($, on) => {
  mock.clock(on, { now: NOW })
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { tokens: 230_000, window: 1_000_000, percent: 23 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 29, resetsAt: '2026-12-10T01:10:00Z' },
        { kind: 'seven_day', percentUsed: 91, resetsAt: '2026-12-11T11:00:00Z' },
      ],
    },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const wide = await $.ui.mount({ ...band(120), surface })
    const all = (await wide.findAll({ type: 'Text' })).map(t => t.text).join(' | ')
    expect(all).toContain('Context')
    expect(all).toContain('23%')
    expect(all).toContain('230k')
    expect(all).toContain('5 saat')
    expect(all).toContain('1s 10d')
    expect(all).toContain('Haftalık')
    expect(all).toContain('91%')
    expect(all).toContain('1g 11s')
    if (surface === 'desktop') {
      const rings = await wide.findAll({ type: 'Svg' })
      expect(rings.length).toBe(3)
      expect(String(rings[2]?.props.source)).toContain('#fb7185')
    }
    await wide.unmount()

    const narrow = await $.ui.mount({ ...band(40), surface })
    const small = (await narrow.findAll({ type: 'Text' })).map(t => t.text).join(' | ')
    expect(small).toContain('Ctx')
    expect(small).not.toContain('230k')
    await narrow.unmount()
  }
})

test('the row follows the usage as it moves, without a turn ending', async ($, on) => {
  const clock = mock.clock(on, { now: NOW })
  let percent = 10
  on('session.usage', () => ({
    value: { startedAt: 0, context: { tokens: percent * 10_000, window: 1_000_000, percent }, rateLimits: [] },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...band(120), surface: 'desktop' })
  expect((await ui.findAll({ type: 'Text' })).map(t => t.text).join(' ')).toContain('10%')
  percent = 42
  await clock.advance(2_000)
  expect((await ui.findAll({ type: 'Text' })).map(t => t.text).join(' ')).toContain('42%')
  await ui.unmount()
})
