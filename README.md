# sanay.space

A personal site about photography, travel and building Vedas. Scrolling moves the view from the photographer to the canal tram, then the illustration fades into My story. Reduced motion, short screens and browsers without JavaScript get a static cover.

Static HTML, CSS and vanilla JavaScript. No framework, build step or tracking. Pushing to `main` updates GitHub Pages and Vercel (sanay.space).

## Run it

```bash
npx serve -l 5173 .
```

or `python3 -m http.server 5173`. To view it on a phone on the same wifi, use the machine's LAN address.

## Pages

- `index.html`: illustrated cover, six stops ending at Vedas, work, photography with a keyboard accessible viewer, selected writing and contact links.
- `map/index.html`: the full map. Every role, win, course and build, linked from the story and work sections. Generated from `tools/map_data.py`.
- `flights/index.html`: the flight log, linked from "43 flights in 45 weeks" in the hero. A seatback in-flight map driven by a reel of boarding stubs, one per flight. Generated, see below.
- `hi/index.html`: the meetup card at `sanay.space/hi`. Keep this path for QR codes. “My links” on the homepage opens the same card. “Get in touch” opens Tally directly. One screen on a phone, no scrolling.
- `case-studies/`: one page per piece plus the hub. Generated, see below. Keep every file name: CVs and LinkedIn link to them.

## Case studies

`python3 tools/build-case-studies.py` builds every page in `case-studies/` from `case-studies/src/*.md`, builds `map/index.html` from `tools/map_data.py`, and refreshes the three featured stories on the main page between the `case-studies:list` markers. Change the `featured` set in `update_index` to change those picks. The vault (`Projects/Substack`) stays the source of truth for the words; the script only restyles them. Beau and Gonzo sit under "Things I made" (the `MADE` set in the script), with Natter linked out to its own page.

## Flights

With Python 3.10 or later, `python3 tools/build-flights.py` builds `flights/index.html` from `tools/flights.csv`. The map is drawn at build time (plate carree, land from `tools/land-110m.json`, Natural Earth 110m via world-atlas 2.0.2), so the page ships ready-made SVG paths and `assets/js/flights.js` only moves the camera, draws the current route and flies the plane. The same build writes the passport (one stamp per country, in order of first landing, filled in by the script as the reel moves) and the "Stats for nerds" drawer, a plain `<details>` whose numbers are all worked out at build time.

`tools/flights.csv` is the public copy of the vault's `Resources/Flight Log.csv`. Refresh it with `python3 tools/flights_data.py` (it reads the vault by default, or pass the CSV path). It keeps public fields only: no booking references, email links, seats, notes or other passengers, and no cancelled, undated or future flights. Trip titles on the site come from the `TRIPS` table in that script, keyed by the vault ID of each trip's first flight, so the vault's own trip names never reach the repo; a new trip needs a line there. A new airport needs a line in `AIRPORTS`.

## Assets

- `assets/css/site.css` defines shared styles. Fraunces, Geist and IBM Plex Mono are self hosted.
- `assets/css/home.css` and `assets/js/home.js` control the cover, mobile navigation and photo viewer. The illustration is `assets/img/canal.webp`. The cover uses native scrolling and needs no video player.
- `assets/css/home-motion.css` ties the story line, prints, mirror zoom and headings to their position on screen. Scrolling back reverses them. Browsers without CSS scroll timelines and visitors who prefer reduced motion see the settled layout.
- `assets/css/case-study.css`, `assets/css/flights.css` and `assets/css/hi.css` style the interior pages. `assets/js/site.js` handles scroll reveals and reading progress there.
- `assets/img/`: The photographs are WebP exports, cropped and resized only. `tools/make-images.sh` rebuilds them from `Pictures/` in this repo and `~/Pictures/portfolio` (set `PHOTOS=` to point elsewhere). Captions are the month each frame was shot, from the camera's EXIF.
- `assets/img/og.jpg`: the link preview. Its source is `tools/og.html`; render that at 1200x630 to update it.

## Adding things

- A photo: export it with a line in `tools/make-images.sh`, then copy a `<figure class="print">` block in the Photography section and update the frame count. The viewer reads the date from the caption.
- A role, win or course: add it to `tools/map_data.py` and rerun the build.
- A story stop: copy an `<li class="beat">` in the route.
- The site shows the first name only ("Sanay"), including page titles and the case-study bylines in `tools/build-case-studies.py`. Keep it that way.
