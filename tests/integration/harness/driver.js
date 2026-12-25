// SPDX-License-Identifier: GPL-2.0-or-later
//
// What the suites use: taps, Chromium, and checks on the on-screen keyboard.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

const UUID = 'osk-nudge@masonflint.com';
const RUN = GLib.getenv('RUN');
const SITE = 'http://localhost:8000';

// GNOME opens the keyboard 300 ms after it's asked to, and Chromium reports
// focus well within 200 ms. "Stays closed" means still closed after this.
const SETTLE_MS = 1200;

export const sleep = ms => GLib.usleep(ms * 1000);

function call(iface, path, method, params) {
    return Gio.DBus.session.call_sync(iface, path, iface, method, params,
        null, Gio.DBusCallFlags.NO_AUTO_START, 10000, null).recursiveUnpack();
}

export function shell(js) {
    const [ok, out] = call('org.gnome.Shell', '/org/gnome/Shell', 'Eval',
        new GLib.Variant('(s)', [js]));
    if (!ok)
        throw new Error(`in gnome-shell: ${out || 'Eval refused'}  <- ${js}`);
    return out ? JSON.parse(out) : null;
}

export const state = () => shell('testkit.state()');

export function waitFor(what, test, timeoutMs = 10000) {
    const end = GLib.get_monotonic_time() + timeoutMs * 1000;
    let result;
    while (!(result = test())) {
        if (GLib.get_monotonic_time() > end)
            throw new Error(`timed out waiting for ${what}; state: ${JSON.stringify(state())}`);
        sleep(50);
    }
    return result;
}

/* Input */

export function tap([x, y], holdMs = 70) {
    shell(`testkit.touchDown(${x}, ${y})`);
    sleep(holdMs);
    shell('testkit.touchUp()');
}

export function swipe([x1, y1], [x2, y2]) {
    shell(`testkit.touchDown(${x1}, ${y1})`);
    for (let i = 1; i <= 10; i++) {
        sleep(16);
        shell(`testkit.touchMove(${x1 + (x2 - x1) * i / 10}, ${y1 + (y2 - y1) * i / 10})`);
    }
    shell('testkit.touchUp()');
}

export function click([x, y]) {
    shell(`testkit.mouseMove(${x}, ${y})`);
    sleep(50);
    shell('testkit.mouseButton(true)');
    sleep(50);
    shell('testkit.mouseButton(false)');
}

// Types on a physical keyboard.
export function type(text) {
    for (const c of text) {
        shell(`testkit.key(${c.codePointAt(0)}, true)`);
        shell(`testkit.key(${c.codePointAt(0)}, false)`);
        sleep(20);
    }
}

// Taps a key of the on-screen keyboard: 'a', 'osk-enter-symbolic', ...
export function tapOsk(name) {
    tap(waitFor(`on-screen key ${name}`, () => shell(`testkit.oskKey('${name}')`)));
    sleep(300);     // it may switch between capitals and small letters
}

/* Chromium. The pages report to the web server's log (see pages/page.js). */

const requests = () => new TextDecoder().decode(GLib.file_get_contents(`${RUN}/http.log`)[1]);
let seen = 0;

// Waits for a report made since the last one waited for.
function report(pattern) {
    return waitFor(`page report ${pattern}`, () => {
        const text = requests();
        const m = new RegExp(pattern).exec(text.slice(seen));
        if (m)
            seen += m.index + m[0].length;
        return m;
    });
}

let pageLeft = 0;
let pageTop = 0;

function placePage(height) {
    const [x, y, , h] = waitFor('a focused window', () => state().frame);
    pageLeft = x;
    pageTop = y + h - Number(height);
}

// Waits for a page to load, and learns where it starts on the screen.
export function pageLoaded(name) {
    placePage(report(`/report/load/${name}/(\\d+)`)[1]);
}

// A new Chromium window can finish loading its page before its toolbars have
// their final height. The page then moves by 30 px, enough to tap the wrong row.
function pageSettled(name) {
    let height = null;
    let since = 0;
    waitFor('the page to keep its size', () => {
        const now = GLib.get_monotonic_time();
        const last = [...requests().matchAll(
            new RegExp(`/report/(?:load|resize)/${name}/(\\d+)`, 'g'))].at(-1)[1];
        if (last !== height)
            [height, since] = [last, now];
        return now - since > 1000 * 1000;
    });
    placePage(height);
}

export const focused = id => report(`/report/focus/${id}\\b`);

export function launch(url = null, extra = []) {
    const args = ['chromium-browser', `--user-data-dir=${GLib.get_home_dir()}/profile`,
        '--ozone-platform=wayland', '--enable-wayland-ime',
        '--no-sandbox', '--test-type',      // no user namespaces in the container
        '--password-store=basic',           // or it waits for a keyring
        '--no-first-run', '--disable-background-networking', '--disable-gpu',
        '--start-maximized', ...extra, ...url ? [url] : ['--new-window']];
    const launcher = new Gio.SubprocessLauncher({flags: Gio.SubprocessFlags.STDERR_MERGE});
    launcher.set_stdout_file_path(`${RUN}/chromium.log`);
    launcher.spawnv(args);
}

let started = false;

// Opens a page and waits until it's ready: a new window the first time, then
// through the address bar.
export function open(name, extra = []) {
    if (started) {
        press(0xff1b);      // Escape, for menus and dialogs
        shell('testkit.closeExtraWindows()');
        waitFor('one window', () => state().windows === 1);
        shell('testkit.focusNewestWindow()');
        closeKeyboard();
        shell('testkit.key(0xffe3, true)');     // Ctrl+L
        press(0x6c);
        shell('testkit.key(0xffe3, false)');
        waitFor('the address bar to have focus', () => state().textFocus);
        sleep(100);
        type(`localhost:8000/${name}.html`);
        press(0xffff);      // Delete, for what Chromium completed it to
        press(0xff0d);      // Enter
    } else {
        launch(`${SITE}/${name}.html`, extra);
        waitFor('the Chromium window', () => state().windows > 0, 20000);
        shell('testkit.focusNewestWindow()');
        started = true;
        pageLoaded(name);
        pageSettled(name);
        closeKeyboard();
        return;
    }
    pageLoaded(name);
    sleep(300);
    closeKeyboard();
}

function press(key) {
    shell(`testkit.key(${key}, true)`);
    shell(`testkit.key(${key}, false)`);
}

export function closeKeyboard() {
    shell('Main.keyboard.close()');
    closed();
}

// Where things are. Fields and links are laid out by pages/page.css.
export const row = (n, column = 0) => [pageLeft + 250 + column * 400, pageTop + 40 + n * 60];
export const blank = () => [pageLeft + 1000, pageTop + 200];
export function addressBar() {
    const [x, , w] = state().frame;
    return [x + w / 2, pageTop - 20];
}

/* Checks */

// The keyboard is in the wrong state, as opposed to a test that went wrong.
class Wrong extends Error {}

export function opens() {
    try {
        waitFor('the keyboard to open', () => state().keyboard, 4000);
    } catch (e) {
        throw new Wrong(e.message);
    }
    sleep(400);
    if (!state().keyboard)
        throw new Wrong('the keyboard opened, then closed again');
}

export function staysClosed() {
    sleep(SETTLE_MS);
    if (state().keyboard)
        throw new Wrong('the keyboard is open');
}

export const closed = () => waitFor('the keyboard to close', () => !state().keyboard, 4000);

// Closed at the end, though it may have been open before.
export const closes = () => {
    closed();
    staysClosed();
};

/* Running */

const tests = [];
export const test = (name, fn) => tests.push({name, fn});
// Documented under "Known gaps" in the README. Passes while the gap exists.
export const knownGap = (name, fn) => tests.push({name, fn, gap: true});

const extension = () => shell(`(e => ({active: e?.state === 1, errors: e?.errors ?? []}))(
    Main.extensionManager.lookup('${UUID}'))`);

function screenshot(name) {
    const file = `${RUN}/${name.replace(/[^a-zA-Z0-9]+/g, '-')}.png`;
    try {
        call('org.gnome.Shell.Screenshot', '/org/gnome/Shell/Screenshot', 'Screenshot',
            new GLib.Variant('(bbs)', [true, false, file]));
    } catch (e) {
        print(`     no screenshot: ${e.message}`);
    }
}

export function run() {
    const only = GLib.getenv('ONLY');
    waitFor('gnome-shell', () => {
        try {
            return state().ready;
        } catch {
            return false;
        }
    }, 30000);
    shell('Main.overview.hide()');

    let failures = 0;
    const wanted = GLib.getenv('SUITE') !== 'control';
    if (extension().active !== wanted) {
        failures++;
        print(`FAIL the extension should be ${wanted ? 'on' : 'off'}`);
    }
    for (const {name, fn, gap} of tests.filter(t => !only || t.name.includes(only))) {
        let error = null;
        try {
            fn();
        } catch (e) {
            error = e;
        }
        if (gap && error instanceof Wrong) {
            print(`gap  ${name}`);
        } else if (gap && !error) {
            failures++;
            print(`FAIL ${name}: this known gap is gone. Make it a normal test and update the README.`);
        } else if (error) {
            failures++;
            print(`FAIL ${name}: ${error.message}`);
            screenshot(name);
        } else {
            print(`ok   ${name}`);
        }
    }

    for (const e of extension().errors) {
        failures++;
        print(`FAIL extension error: ${e}`);
    }
    System.exit(failures ? 1 : 0);
}
