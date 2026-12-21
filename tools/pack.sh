#!/bin/sh
# Build build/osk-nudge@masonflint.com.shell-extension.zip
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
gnome-extensions pack extension --extra-source=lib --out-dir=build --force
zip=build/osk-nudge@masonflint.com.shell-extension.zip
extra=$(unzip -Z1 "$zip" | grep -Ev '^(metadata\.json|extension\.js|lib/|lib/[a-zA-Z]+\.js)$' || true)
[ -z "$extra" ] || { echo "unexpected files in the zip:" >&2; echo "$extra" >&2; exit 1; }
echo "built: $zip"
