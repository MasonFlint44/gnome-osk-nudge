// SPDX-License-Identifier: GPL-2.0-or-later
// Tapping around within one page.
import {
    blank, click, closed, closes, focused, open, opens, row, run, staysClosed, swipe, tap, tapOsk, test,
} from '../harness/driver.js';

test('tap a field', () => {
    open('main');
    tap(row(0));
    focused('first');
    opens();
});
test('field to field while the keyboard is open', () => {
    tap(row(1));
    focused('second');
    opens();
});
test('tap a blank spot', () => {
    tap(blank());
    closes();
});
test('button that focuses a field half a second later', () => {
    tap(row(4));
    focused('first');
    opens();
});
test('the same while the keyboard is open', () => {
    // Slow enough that GNOME hides the keyboard in between.
    tap(row(4));
    closed();
    focused('first');
    opens();
});
test('swipe after a tap, just before a field gets focus', () => {
    tap(blank());
    closes();
    tap(row(4));
    swipe([900, 600], [900, 550]);
    focused('first');
    staysClosed();
    tap(row(0));
    opens();
});
test('hide key of the on-screen keyboard', () => {
    tapOsk('osk-hide-symbolic');
    closes();
});
test('tap a field that already has focus', () => {
    tap(row(0));
    opens();
});
test('field focused 3 s after the tap', () => {
    tap(blank());
    closes();
    tap(row(5));
    focused('first');
    staysClosed();
});
test('swipe on a page whose field has focus', () => {
    open('auto');
    focused('auto');
    swipe([900, 600], [900, 400]);
    staysClosed();
});
test('mouse click on a field', () => {
    open('main');
    click(row(1));
    focused('second');
    staysClosed();
});

run();
