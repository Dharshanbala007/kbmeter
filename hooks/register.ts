// The desktop app has no status line, so this module drives the meter from Claude Code's own usage figures.
import type { EngineInterface, Register, SessionRateLimit } from 'claude-code'

// 1-25% lights one zone ... 76-100% lights four. Green < 50, yellow < 80, else red.
export function colors(five: number): string {
  const colour = five >= 80 ? '255,0,0' : five >= 50 ? '255,255,0' : '0,255,0'
  const lit = Math.max(0, Math.min(4, Math.ceil(five / 25)))
  return [0, 1, 2, 3].map(i => (i < lit ? colour : '0,0,0')).join(',')
}

// Shared with scripts/statusline.js: config.json, last-colors.txt and the `off` flag.
async function folder($: EngineInterface) {
  const custom = await $.env.get('CLAUDE_CONFIG_DIR')
  const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
  return `${custom ?? `${home}/.claude`}/kbmeter`
}

// Returns what happened, for the /meter reply.
async function show($: EngineInterface, limits: SessionRateLimit[], force = false): Promise<string> {
  const dir = await folder($)
  if (await $.fs.exists(`${dir}/off`)) return 'Meter is off.'
  const percent = (kind: string) => limits.find(l => l.kind === kind)?.percentUsed
  const five = percent('five_hour')
  if (five === undefined) return 'No usage data yet; send a message first.'
  const week = percent('seven_day')
  const text = `5h ${Math.round(five)}% | week ${week === undefined ? '--' : `${Math.round(week)}%`}`
  $.ui.status(text)

  if (!(await $.fs.exists(`${dir}/config.json`))) return `${text} (run /kbmeter:setup for keyboard lights)`
  const { exe } = JSON.parse(String(await $.fs.read(`${dir}/config.json`)))
  if (!exe) return text
  const next = colors(five)
  const state = `${dir}/last-colors.txt`
  if (!force && (await $.fs.exists(state)) && (await $.fs.read(state)) === next) return text
  const ran = await $.process.run([exe, 'set', '-e', 'Static', '-b', 'High', '-c', next])
  if (ran.exitCode !== 0) return `${text} (the keyboard did not respond)`
  await $.fs.write(state, next)
  return text
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'meter', description: 'Keyboard usage meter: /meter on or /meter off' })
    const result = await next(e)
    await show($, (await $.session.usage()).rateLimits)
    return result
  })

  on('session.measure', async ($, e, next) => {
    await show($, e.rateLimits)
    return next(e)
  })

  on('command.run', { command: 'meter' }, async ($, e) => {
    const flag = `${await folder($)}/off`
    if (e.args.trim() === 'off') {
      await $.fs.write(flag, '')
      $.ui.status(undefined)
      return { text: 'Meter off. Press Fn+Space for your own lighting.' }
    }
    if (await $.fs.exists(flag)) await $.fs.remove(flag)
    // Always resend, so this brings the colours back after Fn+Space.
    return { text: await show($, (await $.session.usage()).rateLimits, true) }
  })
}
