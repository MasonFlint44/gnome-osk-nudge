// SPDX-License-Identifier: GPL-2.0-or-later
//
// Test only. Runs inside gnome-shell and gives the driver `testkit` over
// org.gnome.Shell.Eval, which only works in unsafe mode.
//
// Touches come from a virtual touchscreen in Mutter, so they take the same way
// through the shell to the app as real ones.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const now = () => GLib.get_monotonic_time();
// Oldest first.
const windows = () => global.get_window_actors().map(a => a.meta_window)
    .sort((a, b) => a.get_stable_sequence() - b.get_stable_sequence());

// Kept while disabled: the shell also restarts this extension when it turns off
// one that was enabled earlier, and a finger that's down has to stay the same.
let devices = null;
function createDevices() {
    const seat = global.stage.context.get_backend().get_default_seat();
    return {
        touch: seat.create_virtual_device(Clutter.InputDeviceType.TOUCHSCREEN_DEVICE),
        mouse: seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE),
        keys: seat.create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE),
    };
}

export default class Testkit extends Extension {
    enable() {
        devices ??= createDevices();
        const {touch, mouse, keys} = devices;

        // What the shell saw, printed when a random run fails.
        const log = [];
        const note = what => log.push(`${Math.round(now() / 1000)} ${what}`);
        Main.inputMethod.connectObject(
            'cursor-location-changed', () => note('cursor'),
            'surrounding-text-set', () => note('text'),
            'input-panel-state', (_im, value) => note(`panel state ${value}`), this);
        Main.keyboard.connectObject('visibility-changed',
            () => note(`keyboard ${Main.keyboard.visible ? 'shown' : 'hidden'}`), this);
        global.stage.connectObject('captured-event', (_stage, event) => {
            const name = {
                [Clutter.EventType.TOUCH_BEGIN]: 'finger down',
                [Clutter.EventType.TOUCH_END]: 'finger up',
            }[event.type()];
            if (name)
                note(`${name} ${event.get_coords().map(Math.round)}`);
            return Clutter.EVENT_PROPAGATE;
        }, this);

        globalThis.testkit = {
            trace: () => log.splice(0),
            // Not menus: closing those this way crashes GNOME Shell 50.6.
            closeExtraWindows: () => windows().slice(1)
                .filter(w => w.window_type === Meta.WindowType.NORMAL)
                .forEach(w => w.delete(global.get_current_time())),
            unmaximize: n => windows()[n].unmaximize(),
            place: (n, x, y, w, h) => windows()[n].move_resize_frame(false, x, y, w, h),
            touchDown: (x, y, finger = 0) => touch.notify_touch_down(now(), finger, x, y),
            touchMove: (x, y) => touch.notify_touch_motion(now(), 0, x, y),
            touchUp: (finger = 0) => touch.notify_touch_up(now(), finger),
            mouseMove: (x, y) => mouse.notify_absolute_motion(now(), x, y),
            mouseButton: down => mouse.notify_button(now(), Clutter.BUTTON_PRIMARY,
                down ? Clutter.ButtonState.PRESSED : Clutter.ButtonState.RELEASED),
            key: (keyval, down) => keys.notify_keyval(now(), keyval,
                down ? Clutter.KeyState.PRESSED : Clutter.KeyState.RELEASED),
            // One of the shell's own buttons. It counts its clicks.
            addButton: (x, y, width, height) => {
                this._button = new St.Button({x, y, width, height, style: 'background: red'});
                this._clicks = 0;
                this._button.connect('clicked', () => this._clicks++);
                Main.layoutManager.addTopChrome(this._button);
            },
            buttonClicks: () => this._clicks,
            removeButton: () => {
                this._button?.destroy();
                this._button = null;
            },
            // The middle of a key of the on-screen keyboard, by icon or label.
            oskKey: name => {
                const find = actor => {
                    if (actor.keyButton?.mapped &&
                        (actor._icon?.icon_name === name || actor.keyButton.label?.toLowerCase() === name))
                        return actor.keyButton;
                    for (const child of actor.get_children()) {
                        const hit = find(child);
                        if (hit)
                            return hit;
                    }
                    return null;
                };
                const button = find(Main.layoutManager.keyboardBox);
                if (!button)
                    return null;
                const [x, y] = button.get_transformed_position();
                return [x + button.width / 2, y + button.height / 2];
            },
            focusNewestWindow: () => {
                Main.overview.hide();
                if (windows().length)
                    Main.activateWindow(windows().at(-1));
            },
            state: () => {
                const w = global.display.focus_window;
                const r = w?.get_frame_rect();
                return {
                    ready: !Main.layoutManager._startingUp,
                    keyboard: !!Main.keyboard.visible,
                    textFocus: !!Main.inputMethod.currentFocus,
                    overview: Main.overview.visible,
                    windows: global.get_window_actors().length,
                    title: w?.title ?? null,
                    frame: r ? [r.x, r.y, r.width, r.height] : null,
                };
            },
        };
        global.context.unsafe_mode = true;
    }

    disable() {
        global.context.unsafe_mode = false;
        Main.inputMethod.disconnectObject(this);
        Main.keyboard.disconnectObject(this);
        global.stage.disconnectObject(this);
        globalThis.testkit.removeButton();
        delete globalThis.testkit;
    }
}
