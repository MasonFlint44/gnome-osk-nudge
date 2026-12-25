// SPDX-License-Identifier: GPL-2.0-or-later
//
//   gjs -m tests/decide.test.js

import System from 'system';
import {TapArm, ARM_EXPIRY_MS} from '../extension/lib/decide.js';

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
    arm.tap(0, field);
    between(arm);
    return arm.textInput(at, {...field, ...state});
}

check('tap then text focus opens', afterTap(), true);
check('no tap', new TapArm().textInput(50, field), false);
check('disarmed in between (page load, new touch...)', afterTap({between: a => a.disarm()}), false);
check('no text focus', afterTap({state: {hasTextFocus: false}}), false);
check('keyboard already showing', afterTap({state: {keyboardVisible: true}}), false);
check('overview showing', afterTap({state: {blocked: true}}), false);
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
    a.tap(20, field);
}}), true);

// Focus while the finger is still down: a long press, for one.
function duringTouch({before = none, report = field, between = () => {}, state = {}} = {}) {
    const arm = new TapArm();
    arm.touchBegin(before);
    const early = arm.textInput(10, report);
    between(arm);
    return !early && arm.tap(900, {...report, ...state});
}
const other = {...field, cursor: '10,70'};
check('text focus during the touch opens when it ends', duringTouch(), true);
check('from one field to another too', duringTouch({before: other}), true);
check('not if the same field just reported again', duringTouch({before: field}), false);
check('not if the focused field had yet to send its cursor',
    duringTouch({before: {...field, cursor: null}}), false);
// A swipe never becomes a tap. What it left behind mustn't count for the next one.
check('not if that was a swipe before the tap', duringTouch({between: a => a.touchBegin(field)}), false);
check('not if the page changed since', duringTouch({between: a => a.disarm()}), false);
check('not if focus is gone again', duringTouch({state: {hasTextFocus: false}}), false);

System.exit(failures ? 1 : 0);
