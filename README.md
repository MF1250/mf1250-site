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

If a change breaks the build, Netlify keeps the last good version live, and the failed deploy shows in Netlify under Deploys.
