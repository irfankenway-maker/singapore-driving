# Woodlands Drive

A calm, realistic driving game on real roads in Singapore: Woodlands, Marsiling, and the expressways down to Toa Payoh North and back. three.js, runs in a web browser.

**This is a game, not official driving instruction. It is not connected with, or approved by, the Land Transport Authority (LTA) or the Singapore Traffic Police.** Read the current official handbooks before any test.

## Play
- **Phone or computer:** https://singapore-driving.vercel.app
- **Steam Deck:** download `Woodlands-Drive-SteamDeck.AppImage` from the [latest release](https://github.com/irfankenway-maker/singapore-driving/releases/latest). The steps are on that page, and the game keeps itself up to date.

## Learn
Learn, on the title and pause menus, has eight short lessons on real roads, 63 questions with a reason for every answer, a mock theory test and a mock driving test. The tests, their points and their pass marks are the game's own, not the official ones. Progress stays on the device, and a lesson can be stopped and carried on later.

## Run it
    npm install
    npm run dev

Then open http://localhost:5291. To try it on a phone on the same Wi-Fi, run `npx vite --host --port 5291` and open the "Network" address it prints.

## Controls
W/S pedals, A/D steer, G/F gear (hold the brake), Q/E signal, L lights, R wipers, C view, T map, B radio, P pause. Gamepad and touch also work: see Controls in the game.

## Rebuild the map from raw data
The raw LTA and OpenStreetMap downloads are not in this repository. [docs/DATA.md](docs/DATA.md) lists where each one comes from.

`tools/export_layers.mjs`, then `.venv/bin/python tools/geom.py`, `tools/names.mjs`, `tools/textures.mjs`, `tools/build.mjs`, `tools/lanes.mjs`, `tools/ease.mjs`, `tools/nudge.mjs`, `tools/nav.mjs`, `tools/places.mjs`, `tools/stops.mjs`. Run `tools/build.mjs` once more at the end: it moves posts out of the driving lines the later steps make. The expressway: `tools/cor_layers.mjs`, then `.venv/bin/python tools/cor_geom.py`, `tools/cor_signs.mjs` and `COR=1 node tools/build.mjs`, before `tools/lanes.mjs` and once more after it. The places are listed in [docs/PLACES.md](docs/PLACES.md). Other vehicles and people: `Blender -b --python tools/traffic.py -- public/data/traffic.glb`. Music: `tools/music.py`, then `tools/encode.sh`. The car: `Blender -b --python tools/car.py -- public/data/car.glb`.

## Checks (silent, need `npm run dev` running)
- `node tools/drive.mjs`: a test driver does the whole loop
- `node tools/play.mjs`: real key presses, touch, pause and saving
- `node tools/routes.mjs 200`: plans random trips and checks every join, one-way street, U-turn and bus lane (no server needed)
- `node tools/follow.mjs`: a test driver follows the sat-nav on six trips, then misses a turn on purpose
- `node tools/trips.mjs`: a test driver finishes all 59 trips, parks and chooses P
- `node tools/signals.mjs`: every junction through full cycles, no conflicting greens (no server needed)
- `node tools/rules.mjs`: red light, bus lane, braking and frame limit checks
- `node tools/drive.mjs "traffic=1"`: the same loop in traffic
- `node tools/traffic.mjs`: watches other road users for ten game minutes at five places
- `node tools/lawful.mjs`: watches every car and person at ten places, day, peak and night, two game minutes each, and counts each broken rule
- `node tools/radio.mjs`: stations, pausing and saving, muted
- `node tools/deck.mjs FILE.AppImage FOLDER`: opens the Steam Deck file (made by `npm run build` in `desktop/`) and drives it with a made-up controller
- `node tools/bench.mjs "Deck 1280x800 high" day`: time per picture

Sources and guesses: [docs/DATA.md](docs/DATA.md). Rules behind the tips: [docs/RULES.md](docs/RULES.md).

## Credits and licences
- **Road data**: lane lines, arrows, signs, traffic lights, kerbs, lamps, bus stops and covered walkways contain information from Land Transport Authority datasets (LTA DataMall and data.gov.sg), accessed on 27 December 2026 and made available under the terms of the [Singapore Open Data Licence](https://data.gov.sg/open-data-licence).
- **Map data**: road directions, building outlines, block numbers and rail lines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The map files in `public/data` made from it are offered under the same licence.
- **Surface textures**: [ambientCG](https://ambientcg.com), CC0 1.0.
- **Classical music**: Chopin recordings from the Musopen Complete Chopin Collection, CC0 1.0. **Lofi, Synth and Calm**: original pieces made with code for this game (`tools/music.py`).
- **Typeface**: Overpass, SIL Open Font Licence 1.1.
- **Code library**: three.js, MIT licence.
- Driving tips are in our own words. No handbook text or pictures are included.
