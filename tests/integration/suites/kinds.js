// SPDX-License-Identifier: GPL-2.0-or-later
// Different kinds of fields, frames, and things that aren't text fields.
import {
    blank, closed, closeKeyboard, focused, knownGap, open, opens, row, run, sleep, staysClosed,
    tap, test,
} from '../harness/driver.js';

let page = null;
const fresh = name => {
    if (page !== name)
        open(name);
    page = name;
    tap(blank());
    closed();
    sleep(300);
};
const field = (name, page, ...where) => test(name, () => {
    fresh(page);
    tap(row(...where));
    opens();
});
const notField = (name, page, ...where) => test(name, () => {
    fresh(page);
    tap(row(...where));
    staysClosed();
});

field('text area', 'kinds', 0);
field('password field', 'kinds', 1);
field('number field', 'kinds', 2);
field('editable element', 'kinds', 3);
field('field in a shadow root', 'kinds', 4);
field('label of a field', 'kinds', 5);
notField('read-only field', 'kinds', 0, 1);
notField('checkbox', 'kinds', 2, 1);
notField('disabled field', 'kinds', 4, 1);
notField('date field', 'kinds', 5, 1);
notField('drop-down', 'kinds', 3, 1);
field('field in a frame', 'frames', 0);
field('field in a frame from another site', 'frames', 1);
test('frame to frame while the keyboard is open', () => {
    tap(row(0));
    opens();
    tap(row(2));
    focused('outer');
    opens();
});
test('slow tap on a field', () => {
    open('main');
    tap(row(0), 350);
    opens();
});
test('long press on a field', () => {
    open('main');
    tap(row(1), 900);
    opens();
});
// Nothing reaches GNOME then.
knownGap('long press on a field that already has focus', () => {
    open('main');
    tap(row(1));
    opens();
    closeKeyboard();
    tap(row(1), 900);
    opens();
});
// Chromium doesn't pass inputmode on to GNOME.
knownGap('field with inputmode=none', () => {
    open('kinds');
    tap(row(1, 1));
    staysClosed();
});

run();
