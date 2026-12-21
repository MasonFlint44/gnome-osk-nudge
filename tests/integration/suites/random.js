// SPDX-License-Identifier: GPL-2.0-or-later
// Quick taps in random order. Whatever came before, the last one decides.
// Full screen and without scrolling, so every tap lands where it should.
import GLib from 'gi://GLib';
import {
    blank, open, row, run, shell, sleep, state, swipe, tap, tapOsk, test,
} from '../harness/driver.js';

const SECONDS = 30;
const seed = Number(GLib.getenv('SEED'));
let last = seed;
const random = n => (last = last * 48271 % 2147483647) % n;

// Each returns whether the keyboard should be open afterwards, or null if it
// changes nothing.
let focus = null;
function field(n, holdMs) {
    tap(row(n), holdMs);
    focus = n;
    return true;
}
const actions = {
    'first': () => field(0),
    'second': () => field(1),
    'third': () => field(2),
    // Changes nothing if the field already has focus (a known gap, see kinds.js).
    'long press': () => (focus === 1 ? tap(row(1), 700) ?? null : field(1, 700)),
    'blank': () => {
        tap(blank());
        focus = null;
        return false;
    },
    'swipe': () => swipe([1000, 420], [1000, 380]) ?? null,
    'hide': () => {
        if (!state().keyboard)
            return null;
        try {
            tapOsk('osk-hide-symbolic');
            return false;
        } catch {
            return null;    // it was just closing
        }
    },
};

test(`random taps, seed ${seed}`, () => {
    open('quick', ['--kiosk']);
    const names = Object.keys(actions);
    const end = Date.now() + SECONDS * 1000;
    let want = false;
    while (Date.now() < end) {
        const did = [];
        shell('testkit.trace()');
        for (let i = 2 + random(4); i > 0; i--) {
            const name = names[random(names.length)];
            const pause = [0, 40, 120, 300][random(4)];
            want = actions[name]() ?? want;
            did.push(`${name}, ${pause} ms`);
            sleep(pause);
        }
        sleep(1100);
        if (state().keyboard !== want) {
            throw new Error(`should be ${want ? 'open' : 'closed'} after: ${did.join('; ')}\n  ${
                shell('testkit.trace()').join('\n  ')}`);
        }
    }
});

run();
