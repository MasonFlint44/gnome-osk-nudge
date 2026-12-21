// SPDX-License-Identifier: GPL-2.0-or-later
//
//   gjs -m tests/decide.test.js

import System from 'system';
import {countsAsTap, shouldOpen, TOUCH_WINDOW_MS, TAP_SLOP_PX} from '../extension/lib/decide.js';

let failures = 0;
function check(name, got, want) {
    if (got === want) {
        print(`ok   ${name}`);
    } else {
        failures++;
        printerr(`FAIL ${name}: got ${got}, want ${want}`);
    }
}

const base = {
    now: 10_000, lastTapAt: 9_800, lastOtherInputAt: null,
    hasTextFocus: true, keyboardVisible: false, blocked: false,
};
const with_ = over => shouldOpen({...base, ...over});

check('tap then text focus opens', with_({}), true);
check('no text focus', with_({hasTextFocus: false}), false);
check('keyboard already showing', with_({keyboardVisible: true}), false);
check('lock screen or overview', with_({blocked: true}), false);
check('never tapped', with_({lastTapAt: null}), false);
check('tap too long ago', with_({lastTapAt: base.now - TOUCH_WINDOW_MS - 1}), false);
check('tap right at the window edge', with_({lastTapAt: base.now - TOUCH_WINDOW_MS}), true);
check('mouse click after the tap', with_({lastOtherInputAt: 9_900}), false);
check('mouse click at the same moment', with_({lastOtherInputAt: 9_800}), false);
check('mouse click before the tap', with_({lastOtherInputAt: 9_000}), true);

check('still finger is a tap', countsAsTap([100, 100], [100, 100], false), true);
check('small wobble is a tap', countsAsTap([100, 100], [110, 115], false), true);
check('at the slop edge is a tap', countsAsTap([0, 0], [TAP_SLOP_PX, 0], false), true);
check('drag is not a tap', countsAsTap([100, 100], [100, 160], false), false);
// Enter on the on-screen keyboard, then the next page focuses its search box.
check('tap on the showing keyboard does not count', countsAsTap([100, 900], [100, 900], true), false);

System.exit(failures ? 1 : 0);
