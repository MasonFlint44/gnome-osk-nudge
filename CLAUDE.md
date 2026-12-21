# OSK Nudge: notes for working on this repo

GNOME Shell 50 extension: opens the on-screen keyboard after a touchscreen tap
focuses a Wayland text field (Chromium/Electron don't trigger it themselves).
README.md explains the why.

## Commands

```sh
npm run lint     # eslint (PATH needs node: ~/.nvm/versions/node/*/bin)
npm test         # gjs -m tests/decide.test.js
./tools/pack.sh  # build/…shell-extension.zip (only extension/ goes in)
```

## Rules

- `extension/lib/decide.js` stays pure (no GI imports) and carries all the
  decisions; `extension.js` only gathers state and calls it. New behavior gets
  a test in `tests/decide.test.js`.
- Public API only: `global.stage` captured-event, `Main.inputMethod`
  (`cursor-location-changed`, `currentFocus`), `Main.keyboard.open/visible`.
  Don't monkeypatch keyboard.js.
- Everything connected or scheduled in `enable()` is disconnected/removed in
  `disable()`.
- Tested on: Ubuntu 26.04, GNOME 50.1, Chromium snap 159 (the homebase panel,
  SunKol 15.6" ILITEK touchscreen). Add a `shell-version` only after testing it.
