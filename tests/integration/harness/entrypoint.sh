#!/bin/bash
# Container entrypoint, as root: install the extension under test and the
# testkit for user "tester", write the settings, then run session.sh.
#   /ext    extension/ of this repo    /tests   this directory
#   /out    logs and screenshots       SUITE    suites/<name>.js to run
set -euo pipefail
export RUN=/run/harness UUID=osk-nudge@masonflint.com
mkdir -p "$RUN" /run/user/1000 /run/dbus /out
chown tester:tester "$RUN" /run/user/1000; chmod 700 /run/user/1000

# gnome-shell needs a system bus. Without /run/systemd it uses its dummy login
# manager instead of failing on the missing logind.
rm -rf /run/systemd /run/dbus/pid
dbus-daemon --system --fork --nopidfile

home=/home/tester; exts=$home/.local/share/gnome-shell/extensions
mkdir -p "$exts" $home/.config/dconf $home/dconf-src
cp -r /ext "$exts/$UUID"
cp -r /tests/harness/testkit "$exts/testkit@osk-nudge.test"

enabled="'testkit@osk-nudge.test', '$UUID'"
[ "$SUITE" != control ] || enabled="'testkit@osk-nudge.test'"
cat > $home/dconf-src/harness <<CONF
[org/gnome/shell]
enabled-extensions=[$enabled]
welcome-dialog-last-shown-version='999'

[org/gnome/desktop/interface]
enable-animations=false
enable-hot-corners=false

[org/gnome/desktop/notifications]
show-banners=false

[org/gnome/desktop/a11y/applications]
screen-keyboard-enabled=true
CONF
dconf compile $home/.config/dconf/user $home/dconf-src
chown -R tester:tester $home

rc=0
runuser -u tester -- env XDG_RUNTIME_DIR=/run/user/1000 \
    dbus-run-session -- /tests/harness/session.sh \
    3>&1 > "$RUN/bus.log" 2>&1 || rc=$?     # session.sh prints to 3
cp -r "$RUN"/. /out/
chmod -R a+rwX /out
exit $rc
