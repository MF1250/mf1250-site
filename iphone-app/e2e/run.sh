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
node drive.mjs & driving=$!
trap 'kill $server $driving' EXIT

# What the phone has saved, straight from the app's own database.
saved() {
  echo "--- $1, $(date +%T)"
  sqlite3 "$(xcrun simctl get_app_container booted com.mf1250.app data)/Documents/SQLite/misfire.db" \
    "SELECT count(*) || ' points on the phone, ' || coalesce(sum(send = 1), 0) || ' waiting, ' || coalesce(sum(send = 2), 0) || ' sent. Last at ' || coalesce(time(max(t), 'unixepoch', 'localtime'), 'never') FROM route;" || true
  echo "$(curl -s localhost:4100/points | node -pe 'JSON.parse(require("fs").readFileSync(0)).length') points on the server"
}

# Every point the phone kept: time, place, accuracy, and whether it was picked (1) or sent (2).
rows() { sqlite3 "$(xcrun simctl get_app_container booted com.mf1250.app data)/Documents/SQLite/misfire.db" 'SELECT * FROM route ORDER BY t;' || true; }

maestro test -e CODE="$code" team.yaml
sleep 30; saved 'Driving with the app open'
maestro test home.yaml
away=$(date +%s)
for _ in $(seq 8); do sleep 10; saved 'Driving with the app in the background'; done
back=$(date +%s)
maestro test back.yaml
sleep 20; saved 'Back in the app'

curl -s localhost:4100/points > shots/points.json
node -e '
  const [from, to] = process.argv.slice(1).map(Number), all = require("./shots/points.json");
  console.log("Points sent, in seconds from going to the background:", all.map((p) => p[0] - from).join(" "));
  const hidden = all.filter((p) => p[0] > from + 5 && p[0] < to);
  console.log(`${all.length} points reached the server, ${hidden.length} of them from while the app was in the background.`);
  process.exit(hidden.length >= 2 ? 0 : 1);
' "$away" "$back" || { failed=1; rows; xcrun simctl spawn booted log show --last 6m --style compact --predicate 'process BEGINSWITH "Misfire"' | grep -iE 'locat|task|suspend|error|fault' | tail -60 | cut -c1-260; }

maestro test example.yaml
exit "${failed:-0}"
