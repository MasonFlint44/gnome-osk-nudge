// SPDX-License-Identifier: GPL-2.0-or-later
//
// Pure decision logic (no GI imports) so it can be unit-tested with plain gjs.

// Backstop only: a tap that focused nothing stops counting after this long, so
// it can't open the keyboard much later. What decides is the order of events
// (see TapArm). Real taps reported focus in 17-112 ms on a slow i5-7200U.
export const ARM_EXPIRY_MS = 2000;

/**
 * Remembers whether a tap is still waiting for the text field it may focus.
 *
 * A tap arms it. Anything showing that the next focus isn't the tap's doing
 * disarms it: a page load (window title change), another window getting focus
 * or a new touch.
 *
 * Chromium can also focus a field while the finger is still down: on a long
 * press, or after a tap that closes the address bar's suggestions. That's
 * remembered until the touch turns out to be a tap. It has to be another field
 * than before, though: a tap on the browser's own buttons can make the focused
 * one report again.
 */
export class TapArm {
    constructor() {
        this._armedAt = null;
        this._newWhileTouching = false;
        this._before = null;
    }

    /** @param {object} s see textInput() */
    touchBegin(s) {
        this.disarm();
        this._before = s;
    }

    /**
     * The touch ended as a tap. Not called for others, such as swipes: they
     * leave nothing behind that the next touchBegin() doesn't reset.
     *
     * @param {number} now     monotonic ms
     * @param {object} s       see textInput()
     * @returns {boolean} whether to open the keyboard
     */
    tap(now, s) {
        const early = this._newWhileTouching;
        this.disarm();
        this._before = null;
        this._armedAt = now;
        return early && this.textInput(now, s);
    }

    disarm() {
        this._armedAt = null;
        this._newWhileTouching = false;
    }

    _isOtherField({cursor}) {
        const before = this._before;
        return !before.hasTextFocus || (before.cursor !== null && before.cursor !== cursor);
    }

    /**
     * An app reported text input state. Returns whether to open the keyboard,
     * and uses up the tap if so. While the keyboard is showing the tap keeps
     * waiting, since GNOME may be about to hide it.
     *
     * @param {number} now   monotonic ms
     * @param {object} s
     * @param {boolean} s.hasTextFocus      a Wayland text field is focused
     * @param {?string} s.cursor            where its cursor is on the screen, or
     *     null if it hasn't said since it got focus
     * @param {boolean} s.keyboardVisible
     * @param {boolean} s.blocked           the overview is showing
     */
    textInput(now, s) {
        if (this._before && s.hasTextFocus && this._isOtherField(s))
            this._newWhileTouching = true;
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
