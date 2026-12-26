#!/bin/bash
# Tries the built app on a simulated iPhone: signs in a team, drives with the app in the background,
# and checks that the route still reached the server. Needs a Mac, Xcode and Maestro.
#   iphone-app/e2e/run.sh path/to/Misfire1250.app
set -euo pipefail
app=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
cd "$(dirname "$0")"
mkdir -p shots

node server.mjs > server.log 2>&1 & server=$!
trap 'kill $server' EXIT
for _ in $(seq 30); do [ -s server.log ] && break; sleep 1; done
code=$(head -1 server.log)

xcrun simctl install booted "$app"
# Open it once by hand. If the tapping below can't start, this still shows whether the app does.
xcrun simctl launch booted com.mf1250.app
sleep 30
xcrun simctl io booted screenshot shots/00-first-open.png
# Highway 200 and the Flathead River road near Plains and Paradise, at about 55 mph.
xcrun simctl location booted start --speed=25 --interval=1 \
  47.4602,-114.8829 47.4403,-114.8562 47.4169,-114.8260 47.3906,-114.8013 47.3701,-114.7702 47.3482,-114.7208 47.3310,-114.6701 47.3207,-114.5903

maestro test -e CODE="$code" team.yaml
away=$(date +%s); sleep 75; back=$(date +%s)
maestro test back.yaml

curl -s localhost:4100/points > shots/points.json
node -e '
  const [from, to] = process.argv.slice(1).map(Number), all = require("./shots/points.json");
  const hidden = all.filter((p) => p[0] > from + 5 && p[0] < to);
  console.log(`${all.length} points reached the server, ${hidden.length} of them from while the app was in the background.`);
  process.exit(hidden.length >= 2 ? 0 : 1);
' "$away" "$back" | tee shots/result.txt

maestro test example.yaml
