# Misfire 1250 website (mf1250.com)

Netlify builds and publishes this repository every time something changes on the `main` branch, usually within a minute or two.

## Ways to edit

- **Site editor (easiest):** go to https://mf1250.com/admin, log in with GitHub, pick a page, change the words, press **Publish**.
- **On GitHub:** open a file in `content/` (one file per page), tap the pencil, edit the text between the quotes, then **Commit changes**.

## What is where

- `content/` holds the words for each page.
- `static/assets/` holds the styling (`site.css`), page behavior (`site.js`), photos and logo.
- `static/planner/` is the Map/Event Plan. It is copied as-is.
- `static/admin/` is the site editor and its settings (`config.yml`).
- `build.py` turns the content into pages. Netlify runs it (see `netlify.toml`).

- `tools/` holds the script that drew the terrain map from public elevation data. Netlify doesn't use it.

## Offline copy

`static/sw.js` keeps the main pages on a visitor's phone so they open with no signal. The newest version always wins when there is service. To turn it off, follow the note at the top of that file; deleting the file is not enough.

If a change breaks the build, Netlify keeps the last good version live, and the failed deploy shows in Netlify under Deploys.

## Live team tracking

- `/live/` is the public map, `/live/organizer/` is the organizer view, and `/live/connect/` is where a team sets up its phone. `/live/?demo` shows an example with made-up teams (`static/live/demo.json`): the middle of Day 3, with three teams broken down on earlier days. Their routes follow real roads but are made up.
- The explanation under the map is the `sections` list in `content/live.json`. `{delay}` in that text fills in the public delay.
- Organizers mark breakdowns on `/live/organizer/`. A team with nothing sent today stays on the map at its last known spot.
- Phones run the free Traccar Client app, which sends locations to `/api/track`. The code is in `netlify/functions/` and `netlify/lib/`, and locations are kept in Netlify Blobs.
- The teams come from `content/competitors.json`. The event days, the public delay and test drives are set in `content/live.json` (Live Tracking in the site editor).
- The organizer password is the `LIVE_KEY` environment variable in Netlify (12 characters or more). Never put it in this repository. Team codes are calculated from it, so changing it means reconnecting every phone.
- Deploy previews keep their own locations, separate from the real site.
- Scoring does not use any of this. It uses onX tracks.
- Tests: `npm install`, then `npm test`.
