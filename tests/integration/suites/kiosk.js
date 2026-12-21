// SPDX-License-Identifier: GPL-2.0-or-later
// Full screen, as on a wall or counter panel.
import {
    blank, closes, focused, open, opens, pageLoaded, row, run, staysClosed, tap, tapOsk, test,
} from '../harness/driver.js';

test('kiosk: tap a field', () => {
    open('main', ['--kiosk']);
    tap(row(0));
    focused('first');
    opens();
});
test('kiosk: field to field', () => {
    tap(row(1));
    focused('second');
    opens();
});
test('kiosk: blank spot', () => {
    tap(blank());
    closes();
});
test('kiosk: link to a page that focuses a field', () => {
    tap(row(2));
    pageLoaded('auto');
    focused('auto');
    staysClosed();
});
test('kiosk: tap that field, then hide', () => {
    tap(row(0));
    opens();
    tapOsk('osk-hide-symbolic');
    closes();
});

run();
