// node scripts/test.js  -- uses a temporary config folder; touches no hardware or real settings.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { colors, text } = require('./statusline');

const O = '0,0,0', G = '0,255,0', Y = '255,255,0', R = '255,0,0';
for (const [n, zones] of [[0, [O, O, O, O]], [10, [G, O, O, O]], [45, [G, G, O, O]], [50, [Y, Y, O, O]], [75, [Y, Y, Y, O]], [80, [R, R, R, R]], [95, [R, R, R, R]]])
  assert.strictEqual(colors(n), zones.join(','), `${n}%`);
assert.strictEqual(text(undefined, undefined), '5h -- | week --');

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'kbmeter-'));
const env = { ...process.env, CLAUDE_CONFIG_DIR: home };
const settings = path.join(home, 'settings.json');
const read = () => JSON.parse(fs.readFileSync(settings, 'utf8'));
const node = (args, input) => execFileSync('node', args, { env, input }).toString();
const setup = (...a) => node([path.join(__dirname, 'setup.js'), ...a]);
const meter = (input) => node([path.join(home, 'kbmeter', 'statusline.js')], input).trim();
const original = { theme: 'dark', statusLine: { type: 'command', command: 'echo mine', padding: 1 } };
try {
  fs.writeFileSync(settings, JSON.stringify(original));
  setup('--text-only');
  setup('--text-only'); // running twice must not wrap itself
  assert.strictEqual(read().theme, 'dark');
  assert.strictEqual(meter('{"rate_limits":{"five_hour":{"used_percentage":45}}}'), 'mine\n5h 45% | week --');
  assert.strictEqual(meter('not json'), 'mine\n5h -- | week --');
  setup('remove');
  assert.deepStrictEqual(read(), original);
  console.log('all tests passed');
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}
