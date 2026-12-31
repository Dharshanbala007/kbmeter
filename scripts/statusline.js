// Status line: usage as text and on the keyboard. Installed to ~/.claude/kbmeter/ by setup.js.
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

// 1-25% lights one zone ... 76-100% lights four. Green < 50, yellow < 80, else red.
function colors(five) {
  const colour = five >= 80 ? '255,0,0' : five >= 50 ? '255,255,0' : '0,255,0';
  const lit = Math.max(0, Math.min(4, Math.ceil(five / 25)));
  return [0, 1, 2, 3].map((i) => (i < lit ? colour : '0,0,0')).join(',');
}

function text(five, week) {
  const pct = (n) => (Number.isFinite(n) ? `${Math.round(n)}%` : '--');
  return `5h ${pct(five)} | week ${pct(week)}`;
}

function main() {
  let input = '', data, config = {}, last;
  try { input = fs.readFileSync(0, 'utf8'); data = JSON.parse(input); } catch {}
  try { config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')); } catch {}

  // Keep whatever status line the user had before.
  if (config.previous) {
    try {
      const out = execSync(config.previous, { input, shell: process.env.SHELL || true, timeout: 3000, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
      process.stdout.write(out.toString().replace(/\r/g, '').replace(/\n*$/, '\n'));
    } catch {}
  }

  const five = data?.rate_limits?.five_hour?.used_percentage;
  console.log(text(five, data?.rate_limits?.seven_day?.used_percentage));

  if (!Number.isFinite(five) || !config.exe || !fs.existsSync(config.exe)) return;
  if (fs.existsSync(path.join(__dirname, 'off'))) return; // turned off with /meter off
  const state = path.join(__dirname, 'last-colors.txt'); // delete to force a resend
  const next = colors(five);
  try { last = fs.readFileSync(state, 'utf8'); } catch {}
  if (next === last) return;
  // ponytail: state says what we sent, not what the keyboard shows (Fn+Space or reboot can differ).
  fs.writeFileSync(state, next);
  spawn(config.exe, ['set', '-e', 'Static', '-b', 'High', '-c', next], { detached: true, stdio: 'ignore', windowsHide: true })
    .on('error', () => {})
    .unref();
}

module.exports = { colors, text };
if (require.main === module) main();
