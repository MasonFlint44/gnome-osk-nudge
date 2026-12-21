// SPDX-License-Identifier: GPL-2.0-or-later
//
// Pure decision logic (no GI imports) so it can be unit-tested with plain gjs.

// Backstop only: a tap that focused nothing stops counting after this long, so
// it can't open the keyboard much later. What decides is the order of events
// (see TapArm). Real taps reported focus in 17-112 ms on a slow i5-7200U.
export const ARM_EXPIRY_MS = 2000;

// A touch that moves further than this is a scroll or swipe, not a tap.
export const TAP_SLOP_PX = 24;

/**
 * Whether a touch counts as a tap that could have focused a text field.
 *
 * Touches on the on-screen keyboard itself don't count: Enter, for one, often
 * leads to a page that focuses a field by itself. Touches elsewhere count even
 * while it's showing: moving to another field makes GNOME hide the keyboard
 * before the new field reports focus, so it has to be opened again.
 *
 * @param {number[]} start   [x, y] where the touch began
 * @param {number[]} end     [x, y] where it ended
 * @param {boolean} onKeyboard   the touch began on the on-screen keyboard
 */
export function countsAsTap(start, end, onKeyboard) {
    if (onKeyboard)
        return false;
    return Math.hypot(end[0] - start[0], end[1] - start[1]) <= TAP_SLOP_PX;
}

/**
 * Remembers whether a tap is still waiting for the text field it may focus.
 *
 * A tap arms it. Anything showing that the next focus isn't the tap's doing
 * disarms it: a page load (window title change), another window getting focus
 * or a new touch.
 */
export class TapArm {
    constructor() {
        this._armedAt = null;
    }

    arm(now) {
        this._armedAt = now;
    }

    disarm() {
        this._armedAt = null;
    }

    /**
     * An app reported text input state. Returns whether to open the keyboard,
     * and uses up the tap if so. While the keyboard is showing the tap keeps
     * waiting, since GNOME may be about to hide it.
     *
     * @param {number} now   monotonic ms
     * @param {object} s
     * @param {boolean} s.hasTextFocus      a Wayland text field is focused
     * @param {boolean} s.keyboardVisible
     * @param {boolean} s.blocked           lock screen or overview showing
     */
    textInput(now, s) {
        if (this._armedAt === null)
            return false;
        if (now - this._armedAt > ARM_EXPIRY_MS) {
            this.disarm();
            return false;
        }
        if (!s.hasTextFocus || s.keyboardVisible || s.blocked)
            return false;
        this.disarm();
        return true;
    }
}
