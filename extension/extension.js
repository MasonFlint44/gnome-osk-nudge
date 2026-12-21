// SPDX-License-Identifier: GPL-2.0-or-later
//
// Chromium (and Chrome, Electron) send text-input-v3 "enable" once when a text
// field gains focus. Mutter 50 only shows the on-screen keyboard when a client
// enables an already-enabled field (GTK does this), so these apps never get the
// keyboard. This extension notices a Wayland text field gaining focus right
// after a touchscreen tap and opens the keyboard itself.
//
// Uses only public API: the stage's captured-event signal, the input method's
// cursor-location-changed signal and currentFocus, and Main.keyboard.open().

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {countsAsTap, shouldOpen} from './lib/decide.js';

// Fallback checks after a tap, for apps that focus a field without reporting a
// cursor location.
const RECHECK_MS = [150, 450];

const nowMs = () => GLib.get_monotonic_time() / 1000;

export default class OskNudgeExtension extends Extension {
    enable() {
        this._lastTapAt = null;
        this._lastOtherInputAt = null;
        this._touchStart = null;
        this._timers = new Set();

        global.stage.connectObject('captured-event',
            (_stage, event) => {
                this._onEvent(event);
                return Clutter.EVENT_PROPAGATE;
            }, this);
        Main.inputMethod.connectObject('cursor-location-changed',
            () => this._maybeOpen(), this);
    }

    disable() {
        global.stage.disconnectObject(this);
        Main.inputMethod.disconnectObject(this);
        for (const id of this._timers)
            GLib.source_remove(id);
        this._timers = null;
        this._touchStart = null;
    }

    _onEvent(event) {
        const T = Clutter.EventType;
        const type = event.type();

        if (type === T.TOUCH_BEGIN || type === T.TOUCH_END || type === T.TOUCH_CANCEL) {
            if (!isTouchscreen(event))
                return;
            const [x, y] = event.get_coords();
            if (type === T.TOUCH_BEGIN) {
                this._touchStart = {at: [x, y], keyboardVisible: !!Main.keyboard.visible};
            } else if (type === T.TOUCH_END && this._touchStart &&
                       countsAsTap(this._touchStart.at, [x, y], this._touchStart.keyboardVisible)) {
                this._lastTapAt = nowMs();
                this._touchStart = null;
                this._scheduleRechecks();
            } else {
                this._touchStart = null;
            }
        } else if (type === T.BUTTON_PRESS && !isTouchscreen(event)) {
            this._lastOtherInputAt = nowMs();
        } else if (type === T.KEY_PRESS && !Main.keyboard.visible) {
            // Keys typed on the on-screen keyboard itself don't count.
            this._lastOtherInputAt = nowMs();
        }
    }

    _scheduleRechecks() {
        for (const ms of RECHECK_MS) {
            const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
                this._timers?.delete(id);
                this._maybeOpen();
                return GLib.SOURCE_REMOVE;
            });
            this._timers.add(id);
        }
    }

    _maybeOpen() {
        if (!this._timers)
            return;
        const open = shouldOpen({
            now: nowMs(),
            lastTapAt: this._lastTapAt,
            lastOtherInputAt: this._lastOtherInputAt,
            hasTextFocus: !!Main.inputMethod.currentFocus,
            keyboardVisible: !!Main.keyboard.visible,
            blocked: Main.sessionMode.isLocked || Main.overview.visible,
        });
        if (!open)
            return;
        // One nudge per tap.
        this._lastTapAt = null;
        Main.keyboard.open(Main.layoutManager.focusIndex);
    }
}

function isTouchscreen(event) {
    const device = event.get_source_device?.() ?? event.get_device?.();
    return device?.get_device_type() === Clutter.InputDeviceType.TOUCHSCREEN_DEVICE;
}
