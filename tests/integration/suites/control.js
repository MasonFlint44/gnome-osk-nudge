// SPDX-License-Identifier: GPL-2.0-or-later
// Without the extension: proves these tests reproduce the problem. If this
// fails, Chromium or GNOME may have fixed it and the extension isn't needed.
import {focused, open, row, run, staysClosed, tap, test} from '../harness/driver.js';

test('without the extension, tapping a field opens nothing', () => {
    open('main');
    tap(row(0));
    focused('first');
    staysClosed();
});
test('nor does tapping it again', () => {
    tap(row(0));
    staysClosed();
});

run();
