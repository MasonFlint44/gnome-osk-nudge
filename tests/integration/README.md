# Integration tests

Real GNOME Shell and real Chromium in a container, with taps from a virtual
touchscreen inside the shell. They take the same way to Chromium as a finger's.
(Playwright's taps go straight into Chromium, so GNOME never sees them.)

```sh
./run.sh                    # all suites, needs Docker
GNOME=50 ./run.sh           # on GNOME 50 instead of 51
./run.sh fields             # one suite
ONLY='hide key' ./run.sh fields
SEED=7 ./run.sh random      # other random taps than the usual ones
REBUILD=1 ./run.sh          # with current Fedora packages
```

Tests in a suite build on each other, so `ONLY` works best for ones that start
with `open()`. Logs, and a screenshot for each failure, end up in
`.out/<GNOME version>/`.

- `suites/`: the tests. `control` runs without the extension, to prove the
  problem is still there.
- `harness/driver.js`: what the suites use (`tap`, `open`, `opens`,
  `staysClosed`...).
- `harness/testkit/`: a test-only extension that makes the touches. It turns on
  GNOME's unsafe mode, so never install it on a real system.
- `pages/`: test pages. They report loads and focus through the web server's
  log, because changing the title would affect what's being tested.

`knownGap` tests pass while a gap from the main README exists and fail once
it's fixed.

Not covered: real touchscreen hardware, and Ubuntu's snap of Chromium.

When changing a rule in `extension/`, also break it on purpose (`EXT=<copy>`)
and check that a test fails.
