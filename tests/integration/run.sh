#!/bin/bash
# run.sh [suite...]   Runs the suites (default: all), each in its own container.
#   GNOME=n     GNOME Shell version to test (default 51)
#   REBUILD=1   rebuild the image with current GNOME and Chromium packages
#   JOBS=n      containers at a time (default 4)
#   ONLY=text   only tests whose name contains it
#   SEED=n      which random taps (default 1)
#   EXT=dir     test another copy of extension/
#   OUT=dir     where logs and screenshots go (default .out/<GNOME>)
set -euo pipefail
cd "$(dirname "$0")"
gnome=${GNOME:-51}
fedora=$((gnome - 6))     # Fedora 44 has GNOME 50, 45 has 51
image=osk-nudge-test:$gnome
ext=$(cd "${EXT:-../../extension}" && pwd)
[ $# -gt 0 ] || { cd suites; set -- *.js; cd ..; set -- "${@%.js}"; }

if [ "${REBUILD:-0}" = 1 ]; then
    docker build -q --pull --no-cache --build-arg FEDORA=$fedora -t "$image" - < Dockerfile
elif ! docker image inspect "$image" >/dev/null 2>&1; then
    docker build -q --build-arg FEDORA=$fedora -t "$image" - < Dockerfile
fi
versions=$(docker run --rm --entrypoint sh "$image" -c 'gnome-shell --version; chromium-browser --version')
echo "$versions"
[[ $versions == "GNOME Shell $gnome."* ]] || { echo "expected GNOME $gnome" >&2; exit 1; }

out=${OUT:-$PWD/.out/$gnome}
[ -n "${OUT:-}" ] || rm -rf "$out"
run_suite() {
    mkdir -p "$out/$1"; rm -f "$out/$1/passed"
    timeout 180 docker run --rm --init --network none --shm-size=1g --name "osk-nudge-$gnome-$1-$$" \
        -v "$ext:/ext:ro" -v "$PWD:/tests:ro" -v "$out/$1:/out" \
        -e LANG=C.UTF-8 -e SUITE="$1" -e ONLY="${ONLY:-}" -e SEED="${SEED:-1}" "$image" > "$out/$1/output.log" 2>&1 &&
        touch "$out/$1/passed"
    printf '== %s\n%s\n' "$1" "$(cat "$out/$1/output.log")"
}
export -f run_suite; export out ext image gnome ONLY
printf '%s\n' "$@" | xargs -P "${JOBS:-4}" -I{} bash -c 'run_suite {} || true'

failed=()
for s in "$@"; do [ -e "$out/$s/passed" ] || failed+=("$s"); done
[ ${#failed[@]} = 0 ] || { echo "FAILED: ${failed[*]} (logs and screenshots: $out)"; exit 1; }
echo "all passed"
