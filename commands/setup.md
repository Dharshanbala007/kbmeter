---
description: Connect the keyboard usage meter to your status line
---
Before running anything, tell the user setup will:
- download L5P-Keyboard-RGB v0.20.8 (about 11 MB) from github.com/4JX/L5P-Keyboard-RGB and check its SHA256,
- change the keyboard colour once as a test,
- set `statusLine` in their Claude settings.json (backed up first; an existing status line keeps showing).

Ask whether to go ahead, or to install text only (no download). Then run one of:

    node "${CLAUDE_PLUGIN_ROOT}/scripts/setup.js"
    node "${CLAUDE_PLUGIN_ROOT}/scripts/setup.js" --text-only

Report the output as it is.
