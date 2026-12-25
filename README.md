# OSK Nudge

A GNOME Shell extension that opens the on-screen keyboard when you tap a text
field in apps that don't ask for it themselves: Chromium, Google Chrome and
Electron apps running natively on Wayland.

## Why

On Wayland, apps tell the desktop about text fields through the
text-input-v3 protocol. Chromium sends "enable" once when a field gains
focus. GNOME's compositor (Mutter, as of GNOME 51) treats that first enable as
"connect this field to the input method" and only shows the on-screen keyboard
when an app enables a field that's already enabled, which GTK apps happen to
do. So on a touchscreen, Firefox and GNOME apps get the keyboard and
Chromium-based apps don't. Newer text-input-v3 adds explicit show/hide
requests; once Chromium and Mutter both use them, this extension becomes
unnecessary.

## What it does

A tap on the touchscreen, followed by a text field reporting focus, opens
GNOME's on-screen keyboard. It stays closed if any of these happen in between:

- the window's title changes: a new page loaded, and it focused the field by
  itself
- another window gets focus, such as an app you just launched
- you touch the screen again
- 2 seconds pass

Swipes aren't taps, and neither are touches on the keyboard itself. It does
nothing on the lock screen or in the overview.

It has no settings, writes no files and makes no network requests.

### Known gaps

Chromium doesn't tell GNOME whether a tap or the page focused a field, so this
is inferred from the order of events:

- A page that loads without changing the window title, then focuses a field
  within 2 seconds of your tap, opens the keyboard. Reloading such a page does
  too.
- A tap that changes the title first and focuses a field a moment later doesn't
  open it, even when that's one page switching views.
- A field that takes more than 2 seconds to get focus after your tap doesn't
  open it.
- After you hide the keyboard, a long press on the field that still has focus
  doesn't open it again. A normal tap does.
- Fields marked `inputmode="none"` open it, because Chromium doesn't pass that
  on to GNOME.

It doesn't patch GNOME Shell, but it relies on shell internals that GNOME
doesn't promise to keep stable, so a GNOME update can break it.

## Requirements

- GNOME Shell 50 or 51, Wayland session.
- **Settings → Accessibility → Typing → Screen Keyboard** turned on.
- The app must run natively on Wayland. For Chromium:
  `--ozone-platform=wayland --enable-wayland-ime`. Under XWayland the desktop
  never learns about the text field, so there's nothing to react to.

## Install

Download the zip from the
[latest release](https://github.com/MasonFlint44/gnome-osk-nudge/releases/latest):

```sh
gnome-extensions install osk-nudge@masonflint.com.shell-extension.zip
# log out and back in (Wayland loads new extensions at login), then:
gnome-extensions enable osk-nudge@masonflint.com
```

Remove with `gnome-extensions uninstall osk-nudge@masonflint.com`.

## Develop

```sh
npm install        # eslint only
npm run lint
npm test           # gjs unit tests for the decision logic
npm run test:integration   # real GNOME and Chromium in Docker, simulated taps
./tools/pack.sh    # build/osk-nudge@masonflint.com.shell-extension.zip
./tools/install-dev.sh     # build and install the working tree
```

## Credits

The idea of opening the keyboard from the shell after a tap comes from
[TechNick Native OSK Fix](https://github.com/nicksimoneau/technick-native-osk-fix)
(MIT). No code is copied from it.

## License

GPL-2.0-or-later. See [LICENSE](LICENSE).
