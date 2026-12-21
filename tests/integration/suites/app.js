// SPDX-License-Identifier: GPL-2.0-or-later
// Pages that act like apps, dialogs, pop-ups, new tabs, slow pages and reload.
import {
    addressBar, closes, focused, knownGap, open, opens, pageLoaded, row, run, sleep, staysClosed, tap,
    test,
} from '../harness/driver.js';

// Opens the app page and taps one of its buttons or links.
const start = (...where) => {
    open('app');
    tap(row(...where));
};
// ...which leads to a page that focuses a field by itself.
const leadsToAuto = (name, ...where) => test(name, () => {
    start(...where);
    pageLoaded('auto');
    focused('auto');
    staysClosed();
});

test('new view that focuses a field', () => {
    start(0);
    focused('view');
    opens();
});
knownGap('the same, with a new title first', () => {
    start(1);
    focused('view');
    opens();
});
test('dialog with a field', () => {
    start(2);
    focused('indialog');
    opens();
});
test("Chromium's own prompt", () => {
    start(3);
    opens();
});
test('field while the title keeps changing', () => {
    start(1, 1);
    sleep(300);
    tap(row(0, 1));
    focused('field');
    opens();
});
test('focus when the finger goes down', () => {
    start(2, 1);
    focused('field');
    opens();
});
test('button that removes focus', () => {
    start(0, 1);
    opens();
    tap(row(3, 1));
    closes();
});
leadsToAuto('page that takes 1 s', 4, 1);
leadsToAuto('page that takes 3 s', 5, 1);
leadsToAuto('new tab', 5);
leadsToAuto('pop-up window', 4);
test("the browser's own tab, while a field has focus", () => {
    open('main');
    open('auto');
    focused('auto');
    tap([150, addressBar()[1] - 43]);
    staysClosed();
});
// The title stays the same, so it's the gap in pages.js again.
knownGap('reload button on a page that focuses a field', () => {
    open('auto');
    focused('auto');
    tap([95, addressBar()[1]]);
    pageLoaded('auto');
    focused('auto');
    staysClosed();
});

run();
