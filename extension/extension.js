// SPDX-License-Identifier: GPL-2.0-or-later
//
// Chromium (and Chrome, Electron) send text-input-v3 "enable" once when a text
// field gains focus. Mutter 50 only shows the on-screen keyboard when a client
// enables an already-enabled field (GTK does this), so these apps never get the
// keyboard. This extension opens it when a touchscreen tap leads to a text
// field being focused.
//
// On the wire, a tapped field and one the page focused by itself look the same.
// What differs is what happens between the tap and the focus: see TapArm.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {countsAsTap, TapArm} from './lib/decide.js';

const nowMs = () => GLib.get_monotonic_time() / 1000;

export default class OskNudgeExtension extends Extension {
    enable() {
        this._arm = new TapArm();
        this._touchStart = null;
        this._window = null;
        this._cursor = null;

        global.stage.connectObject('captured-event',
            (_stage, event) => {
                this._onEvent(event);
                return Clutter.EVENT_PROPAGATE;
            }, this);
        // Both are sent when a field gains focus. The cursor can come more than
        // half a second later, but it's all there is when a field that already
        // has focus is tapped.
        Main.inputMethod.connectObject(
            'surrounding-text-set',
            () => this._onTextInput(),
            'cursor-location-changed', (_im, rect) => {
                this._cursor = `${rect.get_x()},${rect.get_y()}`;
                this._onTextInput();
            },
            'input-panel-state', (_im, state) => {
                // Focus is gone. The next field may not send its cursor until
                // the next touch.
                if (state === Clutter.InputPanelState.OFF)
                    this._cursor = null;
            }, this);
        global.display.connectObject('notify::focus-window',
            () => this._watchWindow(), this);
        this._watchWindow();
    }

    disable() {
        global.stage.disconnectObject(this);
        Main.inputMethod.disconnectObject(this);
        global.display.disconnectObject(this);
        this._window?.disconnectObject(this);
        this._window = null;
        this._touchStart = null;
        this._arm = null;
    }

    // Mutter focuses a window when the finger goes down, so a tap straight into
    // another window's field still arms after this.
    _watchWindow() {
        this._arm.disarm();
        this._window?.disconnectObject(this);
        this._window = global.display.focus_window;
        this._window?.connectObject(
            'notify::title', () => this._arm.disarm(),
            'unmanaged', () => (this._window = null), this);
    }

    _onEvent(event) {
        const T = Clutter.EventType;
        const type = event.type();

        if (![T.TOUCH_BEGIN, T.TOUCH_END, T.TOUCH_CANCEL].includes(type) || !isTouchscreen(event))
            return;

        const at = event.get_coords();
        const start = this._touchStart;
        this._touchStart = null;
        if (type === T.TOUCH_BEGIN) {
            this._arm.touchBegin(this._state());
            this._touchStart = {at, onKeyboard: isOnKeyboard(event)};
        } else {
            const isTap = type === T.TOUCH_END && !!start &&
                countsAsTap(start.at, at, start.onKeyboard);
            this._openIf(this._arm.touchEnd(nowMs(), isTap, this._state()));
        }
    }

    _onTextInput() {
        this._openIf(this._arm.textInput(nowMs(), this._state()));
    }

    _state() {
        return {
            hasTextFocus: !!Main.inputMethod.currentFocus,
            cursor: this._cursor,
            keyboardVisible: !!Main.keyboard.visible,
            blocked: Main.sessionMode.isLocked || Main.overview.visible,
        };
    }

    _openIf(open) {
        if (open)
            Main.keyboard.open(Main.layoutManager.focusIndex);
    }
}

function isOnKeyboard(event) {
    const actor = global.stage.get_event_actor(event);
    return !!actor && Main.layoutManager.keyboardBox.contains(actor);
}

function isTouchscreen(event) {
    const device = event.get_source_device?.() ?? event.get_device?.();
    return device?.get_device_type() === Clutter.InputDeviceType.TOUCHSCREEN_DEVICE;
}
