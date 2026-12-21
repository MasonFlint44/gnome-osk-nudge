// SPDX-License-Identifier: GPL-2.0-or-later
//
// Test only. Runs inside gnome-shell and gives the driver `testkit` over
// org.gnome.Shell.Eval, which only works in unsafe mode.
//
// Touches come from a virtual touchscreen in Mutter, so they take the same way
// through the shell to the app as real ones.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const now = () => GLib.get_monotonic_time();

export default class Testkit extends Extension {
    enable() {
        const seat = global.stage.context.get_backend().get_default_seat();
        const touch = seat.create_virtual_device(Clutter.InputDeviceType.TOUCHSCREEN_DEVICE);
        const mouse = seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
        const keys = seat.create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);

        globalThis.testkit = {
            touchDown: (x, y) => touch.notify_touch_down(now(), 0, x, y),
            touchMove: (x, y) => touch.notify_touch_motion(now(), 0, x, y),
            touchUp: () => touch.notify_touch_up(now(), 0),
            mouseMove: (x, y) => mouse.notify_absolute_motion(now(), x, y),
            mouseButton: down => mouse.notify_button(now(), Clutter.BUTTON_PRIMARY,
                down ? Clutter.ButtonState.PRESSED : Clutter.ButtonState.RELEASED),
            key: (keyval, down) => keys.notify_keyval(now(), keyval,
                down ? Clutter.KeyState.PRESSED : Clutter.KeyState.RELEASED),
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
                const windows = global.get_window_actors().map(a => a.meta_window);
                windows.sort((a, b) => a.get_stable_sequence() - b.get_stable_sequence());
                if (!windows.length)
                    return;
                Main.overview.hide();
                Main.activateWindow(windows.at(-1));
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
        delete globalThis.testkit;
    }
}
