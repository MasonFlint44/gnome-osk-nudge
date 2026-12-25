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

import {TapArm} from './lib/decide.js';

// A touch that moves further than this is a scroll or swipe, not a tap.
const TAP_SLOP_PX = 24;

const nowMs = () => GLib.get_monotonic_time() / 1000;

export default class OskNudgeExtension extends Extension {
    enable() {
        this._arm = new TapArm();
        this._window = null;
        this._cursor = null;

        // Only watches: by refusing to recognize, it leaves the touch to the app.
        this._gesture = new Clutter.ClickGesture({cancel_threshold: TAP_SLOP_PX});
        this._gesture.connectObject(
            'should-handle-sequence', (_gesture, event) => this._onPress(event),
            'may-recognize', () => {
                this._openIf(this._arm.tap(nowMs(), this._state()));
                return false;
            }, this);
        global.stage.add_action_full('osk-nudge-tap', Clutter.EventPhase.CAPTURE, this._gesture);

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
        this._gesture.disconnectObject(this);
        global.stage.remove_action(this._gesture);
        this._gesture = null;
        Main.inputMethod.disconnectObject(this);
        global.display.disconnectObject(this);
        this._window?.disconnectObject(this);
        this._window = null;
        this._cursor = null;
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

    // Returns whether the gesture should follow this press. Touches on the
    // on-screen keyboard itself don't count: Enter, for one, often leads to a
    // page that focuses a field by itself. Touches elsewhere count even while
    // it's showing: moving to another field makes GNOME hide the keyboard before
    // the new field reports focus, so it has to be opened again.
    _onPress(event) {
        if (event.type() !== Clutter.EventType.TOUCH_BEGIN)
            return false;
        this._arm.touchBegin(this._state());
        return !isOnKeyboard(event);
    }

    _onTextInput() {
        this._openIf(this._arm.textInput(nowMs(), this._state()));
    }

    _state() {
        return {
            hasTextFocus: !!Main.inputMethod.currentFocus,
            cursor: this._cursor,
            keyboardVisible: !!Main.keyboard.visible,
            blocked: Main.overview.visible,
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
