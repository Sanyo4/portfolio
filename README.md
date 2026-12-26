# sanay.space

A personal site about photography, travel and building Vedas. Scroll through the forest into the canal, or choose a destination in the index. Reduced motion and browsers without JavaScript use static scenes.

Static HTML, CSS and vanilla JavaScript. No framework, build step or tracking. Pushing to `main` updates GitHub Pages and Vercel (sanay.space).

## Run it

```bash
npx serve -l 5173 .
```

or `python3 -m http.server 5173`. To view it on a phone on the same wifi, use the machine's LAN address.

## Pages

- The homepage in `index.html` has a forest entrance, a canal index, four chapters and a balcony farewell. The story, work history and gallery open in native dialogs.
- `map/index.html`: the full map. Every role, win, course and build, linked from the story and work sections. Generated from `tools/map_data.py`.
- `flights/index.html`: the flight log, linked from the travel chapter. A seatback in-flight map driven by a reel of boarding stubs, one per flight. Generated, see below.
- `hi/index.html`: the meetup card at `sanay.space/hi`. Keep this path for QR codes. “All my links” on the homepage opens the same card. “Get in touch” opens Tally directly. One screen on a phone, no scrolling.
- `case-studies/`: one page per piece plus the hub. Generated, see below. Keep every file name: CVs and LinkedIn link to them.

## Case studies

`python3 tools/build-case-studies.py` builds every page in `case-studies/` from `case-studies/src/*.md` and builds `map/index.html` from `tools/map_data.py`. The vault (`Projects/Substack`) remains the source of truth for the writing.

## Flights

With Python 3.10 or later, `python3 tools/build-flights.py` builds `flights/index.html` from `tools/flights.csv`. The map is drawn at build time (plate carree, land from `tools/land-110m.json`, Natural Earth 110m via world-atlas 2.0.2), so the page ships ready-made SVG paths and `assets/js/flights.js` only moves the camera, draws the current route and flies the plane. The same build writes the passport (one stamp per country, in order of first landing, filled in by the script as the reel moves) and the "Stats for nerds" drawer, a plain `<details>` whose numbers are all worked out at build time.

`tools/flights.csv` is the public copy of the vault's `Resources/Flight Log.csv`. Refresh it with `python3 tools/flights_data.py` (it reads the vault by default, or pass the CSV path). It keeps public fields only: no booking references, email links, seats, notes or other passengers, and no cancelled, undated or future flights. Trip titles on the site come from the `TRIPS` table in that script, keyed by the vault ID of each trip's first flight, so the vault's own trip names never reach the repo; a new trip needs a line there. A new airport needs a line in `AIRPORTS`.

## Assets

- `assets/css/site.css` defines shared styles. Fraunces, Geist and IBM Plex Mono are self hosted.
- `assets/js/home.js` projects the forest, foreground figure, shadow transition and canal on a viewport canvas. The four destinations are framed separately for phones and wide screens. `assets/css/home.css` sets the layout, static fallback and closing dissolve.
- The opening uses `forest.jpg`, `clearing.webp` and `bank.webp`. The figure outline uses the 1536 × 1024 coordinate system of the clearing. The canal and balcony share the 256 × 384 cutout `photographer.webp`. Its template, `photographer.svg`, preserves the outline traced from `balcony.jpg`. Keep this canvas size and transparent padding when replacing the figure so the wrists, cup and rail stay aligned. Mist rises from the water on `canal-city.webp` behind the cutout before the city fades into `balcony-mist.webp`. Both transitions sample the original photograph and illustration on a common pixel grid. The closing runs the effect backwards to reveal `balcony.jpg`. The flattened `canal.webp` combines the background and photographer for the meetup card, 404 page and social preview.
- `tools/interior.py` shares navigation and the balcony footer across the map, flight log and case studies. Run both page generators after changing it. The flight log and study covers use `assets/img/flight.webp` and `assets/img/study.webp`.
- `assets/css/case-study.css`, `assets/css/flights.css` and `assets/css/hi.css` style the interior pages. `assets/js/site.js` handles scroll reveals and reading progress there.
- `assets/img/`: The gallery photographs are WebP exports, cropped and resized only. `tools/make-images.sh` rebuilds them from `Pictures/` in this repo and `~/Pictures/portfolio` (set `PHOTOS=` to point elsewhere). Captions are the month each frame was shot, from the camera's EXIF.
- `assets/img/og.jpg`: the link preview. Its source is `tools/og.html`; render that at 1200x630 to update it.

## Adding things

- A photo: export it with a line in `tools/make-images.sh`, then copy a `<figure class="print">` block in the Photography section and update the frame count. The viewer reads the date from the caption.
- A role, win or course: add it to `tools/map_data.py` and rerun the build.
- To add a story or work entry, copy an article in the corresponding dialog.
- The site shows the first name only ("Sanay"), including page titles and the case-study bylines in `tools/build-case-studies.py`. Keep it that way.
