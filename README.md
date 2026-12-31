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

## Security

- `netlify.toml` sends the security settings browsers follow. It also lists the outside services the map and the site editor may use. If the map gets a new data source, add it there or browsers will block it.
- `build.py` (`CSP`) keeps every other page to files from this site.
- `static/admin/decap/` is the site editor program (Decap CMS 3.19.0), copied unchanged from npm so no outside site can swap it. To update it, copy the new version's `dist/*decap-cms.js` and `.wasm` files over these.
- This repository is public. Never put passwords, keys or anyone's registration details in it.
