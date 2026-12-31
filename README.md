# kbmeter

Shows your Claude 5-hour usage on a Lenovo 4-zone RGB keyboard, plus `5h 12% | week 30%` in the status line.

One zone per started 25%. Green below 50%, yellow 50-79%, red 80% and above.

## Requirements

- Claude Code, in a terminal or the desktop app. In the desktop app the usage shows as a status entry.
- A Claude Pro or Max login. API keys and other providers send no usage limits.
- Node.js 18 or newer.
- Keyboard lights: a Lenovo 4-zone RGB keyboard supported by
  [L5P-Keyboard-RGB](https://github.com/4JX/L5P-Keyboard-RGB), on Windows or Linux x64.
  Anything else still gets the text.
- Linux: you need `unzip`, and permission to access the keyboard device (see the L5P-Keyboard-RGB docs).

Tested on: Windows 11, Lenovo LOQ 15IRX9. Linux is untested.

## Install

    /plugin marketplace add Dharshanbala007/kbmeter
    /plugin install kbmeter@kbmeter
    /kbmeter:setup

## Turn on and off

    /meter on     turn on and resend the colour (use this after pressing Fn+Space)
    /meter off    stop changing the keyboard

Run `/kbmeter:setup` once first, so the keyboard tool is installed.

## Remove

Run `/kbmeter:remove` **before** uninstalling the plugin, then press Fn+Space to restore your lighting.

## License

MIT. L5P-Keyboard-RGB is a separate GPL-3.0 project, downloaded at setup and not included here.
