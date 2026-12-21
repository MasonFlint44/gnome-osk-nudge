// SPDX-License-Identifier: GPL-2.0-or-later
// The address bar and new windows.
import {
    addressBar, blank, closes, focused, launch, open, opens, pageLoaded, row, run, sleep, state,
    staysClosed, tap, tapOsk, test, type, waitFor,
} from '../harness/driver.js';

test('tap the address bar', () => {
    open('auto');       // also puts it in the history, for the suggestion test
    open('main');
    tap(addressBar());
    opens();
});
test('address bar to a field', () => {
    tap(row(0));
    focused('first');
    opens();
});
test('field to the address bar', () => {
    tap(addressBar());
    opens();
});
test('address bar, then quickly a field', () => {
    open('main');
    tap(addressBar());
    opens();
    sleep(300);
    tap(row(0), 150);
    focused('first');
    opens();
});
test('tap a suggestion for a page that focuses a field', () => {
    tap(addressBar());
    opens();
    type('localhost:8000/au');
    sleep(500);
    const [x, y] = addressBar();
    tap([x, y + 122]);      // below what was typed and a web search for it
    pageLoaded('auto');
    focused('auto');
    closes();
});
test('Enter in the address bar', () => {
    open('main');
    tap(addressBar());
    opens();
    type('localhost:8000/auto.html');
    tapOsk('osk-enter-symbolic');
    pageLoaded('auto');
    focused('auto');
    closes();
});
test('new window right after a tap', () => {
    open('main');
    const {windows} = state();
    tap(blank());
    launch();
    waitFor('the new window', () => state().windows > windows);
    waitFor('its address bar to have focus', () => state().textFocus);
    staysClosed();
});

run();
