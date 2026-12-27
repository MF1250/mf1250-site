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

# What the phone has saved, straight from the app's own database.
saved() {
  echo "--- $1, $(date +%T)"
  sqlite3 "$(xcrun simctl get_app_container booted com.mf1250.app data)/Documents/SQLite/misfire.db" \
    "SELECT count(*) || ' points on the phone, ' || coalesce(sum(send = 1), 0) || ' waiting, ' || coalesce(sum(send = 2), 0) || ' sent. Last at ' || coalesce(time(max(t), 'unixepoch', 'localtime'), 'never') FROM route;" || true
  echo "$(curl -s localhost:4100/points | node -pe 'JSON.parse(require("fs").readFileSync(0)).length') points on the server"
}

picture() { xcrun simctl io booted screenshot "shots/$1.png" 2> /dev/null || true; }

# Every point the phone kept: time, place, accuracy, and whether it was picked (1) or sent (2).
rows() { sqlite3 "$(xcrun simctl get_app_container booted com.mf1250.app data)/Documents/SQLite/misfire.db" 'SELECT * FROM route ORDER BY t;' || true; }

maestro test -e CODE="$code" team.yaml || { echo 'The tapping stopped early. What the phone saves next shows whether it is recording.'; tail -40 "$(ls -t ~/.maestro/tests/*/maestro.log | head -1)" | cut -c1-300 || true; }
# Not sooner: moving the phone keeps the Mac busy, and then it drops keys while typing the code.
node drive.mjs & driving=$!
trap 'kill $server $driving' EXIT
sleep 45; saved 'Driving with the app open'
picture 04-recording
# Opening Settings puts the app in the background, like a driver going to another app.
xcrun simctl launch booted com.apple.Preferences
away=$(date +%s)
for _ in $(seq 12); do sleep 10; saved 'Driving with the app in the background'; done
back=$(date +%s)
picture 05-another-app
xcrun simctl launch booted com.mf1250.app
sleep 40; saved 'Back in the app'
picture 06-back

curl -s localhost:4100/points > shots/points.json
node -e '
  const [from, to] = process.argv.slice(1).map(Number), all = require("./shots/points.json");
  console.log("Points sent, in seconds from going to the background:", all.map((p) => p[0] - from).join(" "));
  const hidden = all.filter((p) => p[0] > from + 5 && p[0] < to);
  console.log(`${all.length} points reached the server, ${hidden.length} of them from while the app was in the background.`);
  process.exit(hidden.length >= 2 ? 0 : 1);
' "$away" "$back" || { failed=1; rows; xcrun simctl spawn booted log show --last 8m --style compact --predicate 'process BEGINSWITH "Misfire"' | grep -iE 'locat|task|suspend|error|fault' | tail -60 | cut -c1-260 || true; }

maestro test back.yaml || failed=1
kill $driving && xcrun simctl terminate booted com.mf1250.app || true # so the next part can close the app quickly
maestro test example.yaml || failed=1
exit "${failed:-0}"
