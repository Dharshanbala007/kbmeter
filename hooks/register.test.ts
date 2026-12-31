import { expect, mock, test } from 'claude-code/testing'

test('/meter on resends the colour and /meter off stops it', async ($, on) => {
  const files: Record<string, string> = { '/h/.claude/kbmeter/config.json': '{"exe":"tool"}' }
  const sent: string[] = []
  const key = (path: string) => path.replace(/\\/g, '/').replace(/^[A-Za-z]:/, '')
  mock.env(on, { HOME: '/h' })
  on('fs.exists', (_, e) => ({ value: key(e.path) in files }))
  on('fs.read', (_, e) => ({ value: files[key(e.path)] ?? '' }))
  on('fs.write', (_, e) => {
    files[key(e.path)] = e.text
    return { value: undefined }
  })
  on('fs.remove', (_, e) => {
    delete files[key(e.path)]
    return { value: undefined }
  })
  on('process.run', (_, e) => {
    sent.push(e.argv[e.argv.length - 1] ?? '')
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 1 }, rateLimits: [{ kind: 'five_hour', percentUsed: 45 }] },
  }))
  on('ui.status', () => ({ value: undefined }))
  const run = (args: string) =>
    $.command.run({ command: 'meter', args, origin: { kind: 'composer' } } as never)

  await run('on')
  await run('on')
  expect(sent).toEqual(['0,255,0,0,255,0,0,0,0,0,0,0', '0,255,0,0,255,0,0,0,0,0,0,0'])
  await run('off')
  expect('/h/.claude/kbmeter/off' in files).toBe(true)
  expect(sent.length).toBe(2)
})
