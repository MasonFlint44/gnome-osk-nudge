# Changelog

Uses [semantic versioning](https://semver.org). extensions.gnome.org numbers
uploads on its own (1, 2, 3…), separately from these.

## [Unreleased]

## [1.0.0] - 2026-12-24

First release, for GNOME 50 and 51.

### Added

- Opens the on-screen keyboard when a tap on the touchscreen focuses a text
  field in Chromium, Chrome and Electron apps running natively on Wayland.
- Stays closed when a page focuses a field by itself, as far as GNOME can tell
  the two apart. The README lists the known gaps.
