# Santa Tracker

A family Santa tracker. Plain HTML, CSS and JS with Leaflet (bundled in `vendor/`). No build step, no server.

- `data.js`: houses, route, times. Edit this to change a house name, icon, or arrival time.
- `app.js`: map, animation, popups, replay, TV mode, Easy Read mode.

## Useful links (add to the site address)
- `?replay=1` starts the 45-second replay of the whole trip (share this with Grandpa)
- `?tv=1` TV mode for casting a phone to a TV (landscape)
- `?a11y=1` Easy Read mode (bigger text, high contrast, less motion)
- `?t=30.4` jump to a moment (hours after Dec 24 00:00 UTC) for testing

Map tiles by Esri. Not indexed by search engines (robots.txt and noindex).
