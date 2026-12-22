#!/bin/sh
# Package, sign and install the launcher on the TV.
#   ./build.sh            -> package + install + launch
#   ./build.sh package    -> package only (dist/*.wgt)
# Settings come from .env (copy .env.example) or the environment:
#   TV_IP          your TV's IP address on your home network (required to install)
#   TIZEN_PROFILE  Tizen certificate profile name (default: QuietHome)
#   TIZEN_HOME     Tizen Studio location (default: ~/tizen-studio)
set -eu
cd "$(dirname "$0")"
ROOT="$(pwd)"

# Local, git-ignored settings.
# shellcheck source=/dev/null
[ -f .env ] && . ./.env

TIZEN="${TIZEN_HOME:-$HOME/tizen-studio}/tools/ide/bin/tizen"
SDB="${TIZEN_HOME:-$HOME/tizen-studio}/tools/sdb"
APP_ID="QuietHome0.Launcher"
TIZEN_PROFILE="${TIZEN_PROFILE:-QuietHome}"

[ -x "$TIZEN" ] || {
  echo "Tizen CLI not found at $TIZEN (set TIZEN_HOME). See README."; exit 1
}

# First run: create your personal config from the example.
if [ ! -f src/js/config.js ]; then
  cp src/js/config.example.js src/js/config.js
  echo "Created src/js/config.js from the example. Edit it to set weather/teams, then re-run."
fi

rm -rf build dist && mkdir -p build dist
# Copy only what ships; nothing else from the repo ends up on the TV.
cp -R src/. build/
rm -f build/js/config.example.js
find build -name '.DS_Store' -delete

"$TIZEN" package -t wgt ${TIZEN_PROFILE:+-s "$TIZEN_PROFILE"} -o "$ROOT/dist" -- "$ROOT/build"
WGT=$(ls dist/*.wgt)
echo "Built $WGT"
[ "${1:-}" = "package" ] && exit 0

[ -n "${TV_IP:-}" ] || {
  echo "Set TV_IP in .env (see .env.example) to install on your TV."; exit 1
}
"$SDB" connect "$TV_IP"
SERIAL="$("$SDB" devices | awk -v ip="$TV_IP" '$1 ~ ip {print $1; exit}')"
[ -n "$SERIAL" ] || {
  echo "TV not connected over sdb. Is Developer Mode on with this computer's IP? See README."; exit 1
}
"$TIZEN" install -s "$SERIAL" -n "$(basename "$WGT")" -- "$ROOT/dist"
"$TIZEN" run -s "$SERIAL" -p "$APP_ID"
