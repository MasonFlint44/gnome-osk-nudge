// SPDX-License-Identifier: GPL-2.0-or-later
// Touches that aren't plain taps, and that the extension leaves them alone.
import {
    blank, closeKeyboard, closes, focused, open, opens, row, run, shell, sleep, staysClosed, swipe,
    tap, test, waitFor,
} from '../harness/driver.js';

const uuid = 'osk-nudge@masonflint.com';
const down = ([x, y], finger = 0) => shell(`testkit.touchDown(${x}, ${y}, ${finger})`);
const up = (finger = 0) => shell(`testkit.touchUp(${finger})`);
const isOn = () => shell(`Main.extensionManager.lookup('${uuid}').state === 1`);

test('tap with a small wobble', () => {
    open('main');
    const [x, y] = row(0);
    swipe([x, y], [x + 8, y + 4]);
    focused('first');
    opens();
});
test('two fingers, then a tap', () => {
    tap(blank());
    closes();
    down(blank());
    down([blank()[0], blank()[1] + 150], 1);
    sleep(70);
    up(1);
    up();
    staysClosed();
    open('main');       // Chromium shows a menu for two fingers
    tap(row(1));
    focused('second');
    opens();
});
test("GNOME's own buttons still work", () => {
    shell('testkit.addButton(900, 300, 100, 60)');
    sleep(200);
    tap([950, 330]);
    waitFor('the click', () => shell('testkit.buttonClicks()') === 1, 3000);
    shell('testkit.removeButton()');
});
test("GNOME's swipe up from the bottom edge still opens it", () => {
    tap(blank());
    closes();
    swipe([640, 799], [640, 500]);
    opens();
    closeKeyboard();
});
test('turned off while a finger is down, then on again', () => {
    open('main');       // the swipe scrolled it
    down(blank());
    shell(`Main.extensionManager.disableExtension('${uuid}')`);
    waitFor('the extension to turn off', () => !isOn());
    up();
    tap(row(0));
    focused('first');
    staysClosed();
    shell(`Main.extensionManager.enableExtension('${uuid}')`);
    waitFor('the extension to turn on', isOn);
    tap(row(1));
    focused('second');
    opens();
});
test('turned on while a finger is down', () => {
    tap(blank());
    closes();
    shell(`Main.extensionManager.disableExtension('${uuid}')`);
    waitFor('the extension to turn off', () => !isOn());
    down(blank());
    shell(`Main.extensionManager.enableExtension('${uuid}')`);
    waitFor('the extension to turn on', isOn);
    up();
    staysClosed();
    tap(row(0));
    focused('first');
    opens();
});

run();
