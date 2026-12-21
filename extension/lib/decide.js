// SPDX-License-Identifier: GPL-2.0-or-later
//
// Pure decision logic (no GI imports) so it can be unit-tested with plain gjs.

// How long after a tap a text field may report focus and still count as
// "the tap focused it". Chromium reports within ~100-300 ms.
export const TOUCH_WINDOW_MS = 800;

// A touch that moves further than this is a scroll or swipe, not a tap.
export const TAP_SLOP_PX = 24;

/**
 * Whether a tap that ended at (x2, y2) after starting at (x1, y1) is a tap.
 */
export function isTap(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1) <= TAP_SLOP_PX;
}

/**
 * Whether to open the on-screen keyboard now.
 *
 * @param {object} s
 * @param {number} s.now                 monotonic ms
 * @param {?number} s.lastTapAt          when the last touchscreen tap ended
 * @param {?number} s.lastOtherInputAt   last mouse click or physical key press
 * @param {boolean} s.hasTextFocus       a Wayland text field is focused
 * @param {boolean} s.keyboardVisible
 * @param {boolean} s.blocked            lock screen or overview showing
 */
export function shouldOpen(s) {
    if (!s.hasTextFocus || s.keyboardVisible || s.blocked)
        return false;
    if (s.lastTapAt === null)
        return false;
    // A click or key press after the tap means the user switched to mouse or
    // keyboard: leave the on-screen keyboard closed.
    if (s.lastOtherInputAt !== null && s.lastOtherInputAt >= s.lastTapAt)
        return false;
    return s.now - s.lastTapAt <= TOUCH_WINDOW_MS;
}
