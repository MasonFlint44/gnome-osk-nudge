// SPDX-License-Identifier: GPL-2.0-or-later
//
//   gjs -m tests/decide.test.js

import System from 'system';
import {countsAsTap, TapArm, ARM_EXPIRY_MS, TAP_SLOP_PX} from '../extension/lib/decide.js';

let failures = 0;
function check(name, got, want) {
    if (got === want) {
        print(`ok   ${name}`);
    } else {
        failures++;
        printerr(`FAIL ${name}: got ${got}, want ${want}`);
    }
}

const none = {hasTextFocus: false, cursor: null, keyboardVisible: false, blocked: false};
const field = {hasTextFocus: true, cursor: '10,10', keyboardVisible: false, blocked: false};
// A tap at t=0, then `between`, then a text-input report at `at`.
function afterTap({between = () => {}, at = 50, state = {}} = {}) {
    const arm = new TapArm();
    arm.touchBegin(none);
    arm.touchEnd(0, true, field);
    between(arm);
    return arm.textInput(at, {...field, ...state});
}

check('tap then text focus opens', afterTap(), true);
check('no tap', new TapArm().textInput(50, field), false);
check('disarmed in between (page load, new touch...)', afterTap({between: a => a.disarm()}), false);
check('no text focus', afterTap({state: {hasTextFocus: false}}), false);
check('keyboard already showing', afterTap({state: {keyboardVisible: true}}), false);
check('lock screen or overview', afterTap({state: {blocked: true}}), false);
check('slow app, still within the backstop', afterTap({at: ARM_EXPIRY_MS}), true);
check('past the backstop', afterTap({at: ARM_EXPIRY_MS + 1}), false);
check('a report without focus keeps waiting',
    afterTap({between: a => a.textInput(10, {...field, hasTextFocus: false})}), true);
check('opens once per tap', afterTap({between: a => a.textInput(10, field)}), false);
// Address bar to a page field: the old field may report before GNOME hides the
// keyboard, then the new one reports.
check('field to field while the keyboard is showing',
    afterTap({between: a => a.textInput(10, {...field, keyboardVisible: true})}), true);
check('a new tap re-arms', afterTap({between: a => {
    a.touchBegin(none);
    a.touchEnd(20, true, field);
}}), true);

// Focus while the finger is still down: a long press, for one.
function duringTouch({before = none, report = field, isTap = true, between = () => {}, state = {}} = {}) {
    const arm = new TapArm();
    arm.touchBegin(before);
    const early = arm.textInput(10, report);
    between(arm);
    return !early && arm.touchEnd(900, isTap, {...report, ...state});
}
const other = {...field, cursor: '10,70'};
check('text focus during the touch opens when it ends', duringTouch(), true);
check('from one field to another too', duringTouch({before: other}), true);
check('not if the same field just reported again', duringTouch({before: field}), false);
check('not if the focused field had yet to send its cursor',
    duringTouch({before: {...field, cursor: null}}), false);
check('not if it was a swipe', duringTouch({isTap: false}), false);
check('not if the page changed since', duringTouch({between: a => a.disarm()}), false);
check('not if focus is gone again', duringTouch({state: {hasTextFocus: false}}), false);

check('still finger is a tap', countsAsTap([100, 100], [100, 100], false), true);
check('small wobble is a tap', countsAsTap([100, 100], [110, 115], false), true);
check('at the slop edge is a tap', countsAsTap([0, 0], [TAP_SLOP_PX, 0], false), true);
check('drag is not a tap', countsAsTap([100, 100], [100, 160], false), false);
// Enter on the on-screen keyboard, then the next page focuses its search box.
check('tap on the keyboard itself does not count', countsAsTap([100, 900], [100, 900], true), false);

System.exit(failures ? 1 : 0);
