// node setup.js [--text-only]   connect the meter
// node setup.js remove          disconnect and restore the previous status line
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');

const RELEASE = 'https://github.com/4JX/L5P-Keyboard-RGB/releases/download/v0.20.8/';
const BUILDS = {
  win32: ['legion-kb-rgb-windows.zip', 'ab9b7175266962e713a0b4b6a7f6f455e86078e2999c081ae402be84ee8561e1'],
  linux: ['legion-kb-rgb-linux.zip', 'bda6d72e3d8586d4cf857778e35f7edc2bc83673d36ba49f33fade7a5bc57bc4'],
};

const claude = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const dir = path.join(claude, 'kbmeter');
const settingsFile = path.join(claude, 'settings.json');
const command = `node "${path.join(dir, 'statusline.js').replace(/\\/g, '/')}"`;

const readJson = (f, fallback) =>
  fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')) : fallback;
const save = (s) => fs.writeFileSync(settingsFile, JSON.stringify(s, null, 2) + '\n');

async function getTool() {
  const build = BUILDS[process.platform];
  if (!build || process.arch !== 'x64') return console.log('No keyboard tool for this system: text only.'), null;
  const [name, sha] = build;
  const res = await fetch(RELEASE + name);
  if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`);
  const zip = Buffer.from(await res.arrayBuffer());
  if (crypto.createHash('sha256').update(zip).digest('hex') !== sha) throw new Error('hash mismatch, nothing installed');
  const out = path.join(dir, 'tool');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(dir, name), zip);
  if (process.platform === 'win32') execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', path.join(dir, name), '-C', out]);
  else execFileSync('unzip', ['-o', path.join(dir, name), '-d', out]);
  const file = fs.readdirSync(out).find((f) => f.startsWith('legion-kb-rgb'));
  if (!file) throw new Error('tool not found in the download');
  const exe = path.join(out, file);
  if (process.platform !== 'win32') fs.chmodSync(exe, 0o755);
  const test = spawnSync(exe, ['set', '-e', 'Static', '-b', 'High', '-c', Array(4).fill('0,255,0').join(',')], { timeout: 15000 });
  if (test.status !== 0) return console.log('This keyboard did not respond (unsupported model, or no permission): text only.'), null;
  console.log('The keyboard should now be green.');
  return exe;
}

async function install(textOnly) {
  const settings = readJson(settingsFile, {});
  fs.mkdirSync(dir, { recursive: true });
  const configFile = path.join(dir, 'config.json');
  const old = readJson(configFile, {});
  const current = settings.statusLine?.command;
  const previous = current === command ? old.previous : current;
  const exe = textOnly ? null : await getTool();
  fs.copyFileSync(path.join(__dirname, 'statusline.js'), path.join(dir, 'statusline.js'));
  fs.writeFileSync(configFile, JSON.stringify({ exe, previous }, null, 2) + '\n');
  for (const f of ['last-colors.txt', 'off']) fs.rmSync(path.join(dir, f), { force: true });
  if (fs.existsSync(settingsFile)) fs.copyFileSync(settingsFile, settingsFile + '.bak-kbmeter');
  save({ ...settings, statusLine: { ...settings.statusLine, type: 'command', command } });
  console.log('Connected. Restart Claude Code and send a message.');
  if (settings.env?.ANTHROPIC_BASE_URL || settings.env?.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY)
    console.log('Note: an API key or custom endpoint is set. Usage limits are only sent on Claude Pro/Max logins.');
}

function remove() {
  const settings = readJson(settingsFile, {});
  if (settings.statusLine?.command !== command) return console.log('Meter is not connected; nothing changed.');
  const { previous } = readJson(path.join(dir, 'config.json'), {});
  if (previous) settings.statusLine.command = previous;
  else delete settings.statusLine;
  save(settings);
  console.log('Disconnected. Press Fn+Space to get your lighting back.');
}

const args = process.argv.slice(2);
if (args[0] === 'remove') remove();
else install(args.includes('--text-only')).catch((e) => { console.error(`Setup failed: ${e.message}`); process.exitCode = 1; });
