# Misfire 1250 iPhone app

Records each team's route, shows everyone on an offline map, and carries the standings, rules and guide with no signal. onX Offroad tracks are still what gets scored.

## What it needs before it can go live

1. **Live tracking on the site.** The app talks to `/api/app/...` on mf1250.com. That code sits with live tracking in the pull request that is on hold. Until it is live, the example day, the practice drive, the map and the guide work, and team codes don't.
2. **An Apple Developer account** in the LLC's name ($99 a year).
3. **The blanks in `content/app.json`:** the organizers' phone numbers and an approved privacy policy.

## Put it on your own iPhone

You need a Mac with Xcode, and a cable. A free Apple ID is enough to try it, but Apple makes that copy stop opening after 7 days, and you can run the last step again.

1. In the repository's folder: `npm ci && python3 build.py`
2. In this folder: `npm ci && npm run data`
3. `npx expo prebuild -p ios`, then open `ios/Misfire1250.xcworkspace` in Xcode.
4. Under Signing & Capabilities, pick your Apple ID as the team. If Apple says the name is taken, add something to the end of the bundle identifier.
5. Plug in the iPhone, choose it at the top, set the scheme to Release, and press Run.
6. In the app, choose "I'm on a team", then "Take a practice drive". When iOS asks about location, allow it, and choose Always when it asks again.

## Send it to teams and to the App Store

Once the Apple account exists: Product > Archive in Xcode, then Distribute. TestFlight comes first, so teams can try it before the public can. Raise `version` in `app.json` for each release and `buildNumber` for each upload. Tell Apple's reviewers to tap "See an example day", which needs no code.

## Change things later

| To change | Do this | New version needed? |
| --- | --- | --- |
| Rules, schedule, places, gear, contacts, the notice on Today | Edit the site as usual (`content/`) | No. Phones pick it up the next time they have signal |
| Alerts and standings | In the app, signed in as an organizer | No |
| Icon, screens, how it works | Edit here and send a new version to Apple | Yes |

## Codes and passwords

Organizers sign in with the live tracking password, then find every team's code under Teams and codes on the Event tab. Codes come from that password, so changing it changes every code.

## How it is put together

- `src/app` screens, `src/ui` shared parts, `src/lib` everything else. `recorder.ts` keeps the route and `sync.ts` sends it.
- The phone keeps every point. It sends only the ones that shape the route, in batches, when there is signal.
- `assets/map/basemap.pack` is the saved map of western Montana, made by `map/build-pack.mjs`. `map/page.js` draws it with the site's own `static/live/map-style.js`.
- `npm run check` and `npm test` check the code. `e2e/run.sh` drives a simulated iPhone, and GitHub runs it on every push (`.github/workflows/iphone-app.yml`).
- `node mockup/build.mjs` makes the clickable browser version.
