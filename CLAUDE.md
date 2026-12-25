# Santa Tracker: notes for AI assistants

Family Santa tracker, hosted on GitHub Pages straight from the `main` branch root. A push to `main` deploys in about a minute. There is no build step.

## Files
- `index.html`: page shell and buttons. Script and style links carry `?v=N`. **Bump N whenever you change `app.js`, `data.js` or `style.css`**, so phones do not show a stale copy.
- `data.js`: all content. Houses (name, emoji icon, color, city-level lat/lon, time zone, arrival time) and the route (stops, greetings, fun facts). Most requests ("change Hudson's icon", "fix a fact") only touch this file.
- `app.js`: map, animation, popups, replay, TV mode, Easy Read mode, hide/show buttons toggle (remembered per device). House icons are emoji (`icon` in `data.js`). Two houses also have a small custom drawing, chosen with `svg: 'hockey'` or `svg: 'garbage'` and defined in the `ICONS` list in `app.js`.
- Slim replay: a replay starts with `body.slim`, which leaves only the status pill and one thin bar. The ☰ button brings the title, stats and buttons back for that replay. TV mode's house list is hidden for the whole replay (`body.replaying`).
- Replay pacing lives in `replayRate()` in `app.js`: fast over the oceans, slow through the family houses.
- `style.css`: all styling, including `body.a11y` (Easy Read) and `body.tv` (TV mode) overrides.
- `vendor/`: Leaflet, bundled on purpose. Do not switch to a CDN.

## Rules
- House pins stay city-level. Never add exact addresses. First names only.
- Times: a stop's `t` is hours after Dec 24 00:00 UTC. Houses use `off` (UTC offset on Dec 25) and `m` (minutes after local midnight, negative means before). Keep house times in order of the route.
- Keep `robots.txt` (Disallow all) and the `noindex` meta tag. The site is unlisted, not private.
- No secrets or tokens in the repo. It is public.
- Map tiles come from Esri's public tile server. CARTO's free tiles stopped working, so do not switch back.

## Testing
Serve the folder (`python3 -m http.server`) and open it. Handy URLs: `?t=30.4` (jump to a moment), `?replay=1`, `?tv=1`, `?a11y=1`. Check phone portrait (390x844) and phone landscape (844x390) after layout changes.

## Shipping
Work on a branch, open a PR, merge to `main`. The site updates after the merge.
