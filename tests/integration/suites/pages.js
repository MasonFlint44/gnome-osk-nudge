// SPDX-License-Identifier: GPL-2.0-or-later
// Pages that focus a field by themselves when they load.
import {
    closes, focused, knownGap, open, opens, pageLoaded, row, run, staysClosed, tap, tapOsk, test,
} from '../harness/driver.js';

test('link to a page that focuses a field', () => {
    open('main');
    tap(row(2));
    pageLoaded('auto');
    focused('auto');
    staysClosed();
});
test('tap that field', () => {
    tap(row(0));
    opens();
});
test('Enter on the on-screen keyboard leads to such a page', () => {
    open('main');
    tap(row(0));
    focused('first');
    opens();
    tapOsk('a');
    tapOsk('osk-enter-symbolic');
    pageLoaded('auto');
    focused('auto');
    closes();
});
test('Enter on it leads to one with the same title', () => {
    open('main');
    tap(row(1));
    focused('second');
    opens();
    tapOsk('osk-enter-symbolic');
    pageLoaded('sametitle');
    focused('same');
    closes();
});
knownGap('link to such a page with the same title', () => {
    open('main');
    tap(row(3));
    pageLoaded('sametitle');
    focused('same');
    staysClosed();
});

run();
