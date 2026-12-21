#!/bin/bash
# As "tester", inside dbus-run-session: page server, headless gnome-shell, suite.
set -uo pipefail
exec >&3 2>&1 3>&-      # past the noise of the bus and its services
cd ~ || exit
export XDG_SESSION_TYPE=wayland WAYLAND_DISPLAY=wayland-0
python3 -u /tests/harness/server.py /tests/pages > "$RUN/http.log" 2>&1 &
gnome-shell --headless --no-x11 --virtual-monitor 1280x800 > "$RUN/shell.log" 2>&1 &
shell=$!

gjs -m "/tests/suites/$SUITE.js"
rc=$?
pkill -f user-data-dir
kill "$shell" 2>/dev/null
[ $rc = 0 ] || grep -A5 'JS ERROR' "$RUN/shell.log"
exit $rc
