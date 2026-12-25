# OSK Nudge: notes for working on this repo

GNOME Shell 50-51 extension: opens the on-screen keyboard after a touchscreen tap
focuses a Wayland text field (Chromium/Electron don't trigger it themselves).
README.md explains the why.

## Commands

```sh
npm run lint     # eslint (PATH needs node: ~/.nvm/versions/node/*/bin)
npm test         # gjs -m tests/decide.test.js
npm run test:integration   # Docker, GNOME 51; GNOME=50 for 50. See its README
./tools/pack.sh  # build/…shell-extension.zip (only extension/ goes in)
```

## Rules

- `extension/lib/decide.js` stays pure (no GI imports) and carries the
  decisions; `extension.js` only gathers state and calls it. New behavior gets
  a test in `tests/decide.test.js` and one in `tests/integration/suites/`.
- Watch touches with the `Clutter.ClickGesture` on `global.stage`, not with event
  signals such as `captured-event`: Mutter plans to drop those (mutter!5440).
  The gesture must never recognize, or it takes taps away from GNOME's buttons.
- Don't monkeypatch keyboard.js. Use that gesture, `global.display`
  focus-window, the window's title, `Main.inputMethod`
  (`cursor-location-changed`, `currentFocus`) and `Main.keyboard`.
- Everything connected in `enable()` is disconnected in `disable()`.
- Add a `shell-version` only after testing it, and to the matrix in ci.yml.
  Tested so far: on real hardware, Ubuntu 26.04, GNOME 50.1, Chromium snap 159;
  in the integration tests, GNOME 50.6 and 51.2.
- Follow the extensions.gnome.org review guidelines
  (https://gjs.guide/extensions/review-guidelines/review-guidelines.html). No
  code for cases that can't happen: the shell already disables the extension on
  the lock screen, so it doesn't check for that.

## Releasing

1. Add a dated `## [x.y.z] - YYYY-MM-DD` section to CHANGELOG.md.
2. Set `version-name` in `extension/metadata.json` to `x.y.z`. Don't set
   `version`: extensions.gnome.org manages it.
3. Commit and push, then
   `git tag -a vx.y.z -m 'OSK Nudge x.y.z' && git push origin vx.y.z`.
4. `release.yml` checks that they agree, runs CI and publishes the zip. Upload
   that zip to extensions.gnome.org.

## What the logs showed (GNOME 50.1, Chromium 159)

- A tapped field and one the page focuses by itself send the same updates.
  Only a tap on a field that already has focus looks different: the same
  cursor location is sent again.
- Page loads changed the window title before the new page focused a field.
- Tapped fields reported focus 17-112 ms after the finger lifted.
- Text (`surrounding-text-set`) comes with the focus. The cursor location can
  come much later after leaving the address bar, even only at the next touch,
  wherever that lands. So a report during a touch doesn't prove the touch
  focused something.
- Chromium can focus a field before the finger lifts: long presses, and taps
  that close the address bar's suggestions.
- A reload, or a link to a page with the same title, looks just like a slow
  focus within the page. Nothing GNOME receives tells them apart.
- When the next field gets focus within 50 ms, GNOME never hides an open
  keyboard, even if a page load caused it. That isn't the extension's doing.
- Don't add delayed "is a field focused?" checks after a tap. They opened the
  keyboard for a tap on the tab strip while the old page still had focus.
