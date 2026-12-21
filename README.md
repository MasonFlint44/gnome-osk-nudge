# OSK Nudge

A GNOME Shell extension that opens the on-screen keyboard when you tap a text
field in apps that don't ask for it themselves: Chromium, Google Chrome and
Electron apps running natively on Wayland.

## Why

On Wayland, apps tell the desktop about text fields through the
text-input-v3 protocol. Chromium sends "enable" once when a field gains
focus. GNOME's compositor (Mutter, as of GNOME 50) treats that first enable as
"connect this field to the input method" and only shows the on-screen keyboard
when an app enables a field that's already enabled, which GTK apps happen to
do. So on a touchscreen, Firefox and GNOME apps get the keyboard and
Chromium-based apps don't. Newer text-input-v3 adds explicit show/hide
requests; once Chromium and Mutter both use them, this extension becomes
unnecessary.

## What it does

When a Wayland text field reports focus within 800 ms of a **tap on a
touchscreen**, and the keyboard isn't already showing, it opens GNOME's
on-screen keyboard. That's all.

- Mouse clicks and physical key presses never open it; a click or key press
  after a tap cancels that tap.
- Drags and swipes aren't taps (more than 24 px of movement).
- Taps that start while the keyboard is showing (keys, or taps that dismiss
  it) don't count, so pressing Enter on a page that then focuses a field by
  itself doesn't reopen the keyboard.
- It does nothing on the lock screen or in the overview, where GNOME already
  handles its own fields.
- It only uses public GNOME Shell API (no patching of the keyboard code), has
  no settings, writes no files and makes no network requests.

## Requirements

- GNOME Shell 50, Wayland session.
- **Settings → Accessibility → Typing → Screen Keyboard** turned on.
- The app must run natively on Wayland. For Chromium:
  `--ozone-platform=wayland --enable-wayland-ime`. Under XWayland the desktop
  never learns about the text field, so there's nothing to react to.

## Install

```sh
./tools/install-dev.sh
# log out and back in (Wayland loads new extensions at login), then:
gnome-extensions enable osk-nudge@masonflint.com
```

Remove with `gnome-extensions uninstall osk-nudge@masonflint.com`.

## Develop

```sh
npm install        # eslint only
npm run lint
npm test           # gjs unit tests for the decision logic
./tools/pack.sh    # build/osk-nudge@masonflint.com.shell-extension.zip
```

## Credits

The idea of opening the keyboard from the shell after a tap comes from
[TechNick Native OSK Fix](https://github.com/nicksimoneau/technick-native-osk-fix)
(MIT). No code is copied from it.

## License

GPL-2.0-or-later. See [LICENSE](LICENSE).
