// SPDX-License-Identifier: GPL-2.0-or-later
// Two windows side by side, each with the main page.
import {
    closeKeyboard, focused, launch, open, opens, pageLoaded, row, run, shell, sleep, state,
    staysClosed, tap, test, waitFor,
} from '../harness/driver.js';

let y = 0;
const left = n => [250, y + n * 60];
const right = n => [890, y + n * 60];

test('field in the focused window', () => {
    open('main');
    y = row(0)[1];
    launch('http://localhost:8000/main.html', ['--new-window']);
    waitFor('two windows', () => state().windows === 2);
    pageLoaded('main');
    shell('testkit.unmaximize(0); testkit.unmaximize(1)');
    sleep(800);
    shell('testkit.place(0, 0, 32, 640, 760); testkit.place(1, 640, 32, 640, 760)');
    waitFor('the windows to move', () => state().frame[0] === 640);
    sleep(500);
    tap(right(0));
    focused('first');
    opens();
});
test('field in the other window while the keyboard is open', () => {
    tap(left(0));
    focused('first');
    opens();
});
test('back to the field that had focus', () => {
    tap(right(0));
    opens();
});
test('field in the other window while the keyboard is closed', () => {
    closeKeyboard();
    tap(left(1));
    focused('second');
    opens();
});
test('title bar of the other window, whose field had focus', () => {
    closeKeyboard();
    tap([1040, 52]);
    staysClosed();
});

run();
