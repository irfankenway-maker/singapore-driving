# Data used, and what it does not tell us

All accessed on 27 December 2026. Raw downloads stay in `raw/`, which git ignores.

## Land Transport Authority, under the Singapore Open Data Licence (https://data.gov.sg/open-data-licence)
From data.gov.sg: LTA Lane Marking `d_fa71cc0c433275f4d2b0133358cc4fbf`, Arrow Marking `d_2771fb949ceea676dd3eecade3830c5b`, Word Marking `d_dfd0b6e8d5e82643d8278690e576a523`, Traffic Sign `d_bbf0132c7290d6838f82003972d933d5`, Traffic Signal Aspect `d_44cc2bba6131f9057fb92f367eba69ed`, Kerb Line `d_45d62178079823aea49a2a7d3d7803c7`, Lamp Post `d_ca109de3e83efdd9a10bc5f3dda70a98`, Bus Stop `d_3f172c6feb3f4f92a2f47d93eed2908a`, School Zone `d_abf023b38d9bc451484e3d67b562bc5c`, Silver Zone `d_dc343c021aa470fc71da90d31e552a9a`, Gantry `d_753090823cc9920ac41efaa6530c5893`, Guardrail `d_b4d95c3f6955fa8ddbd81682049512e2`, Vehicular Bridge/Underpass/Flyover `d_97268dd70d5634bbed12c7845852ec4b`, Retaining Wall `d_d0682093ceacbbddca72e787dfcc3fc4`.

From LTA DataMall static files (September 2026 set): Bollard, Covered Link Way, Footpath, Kerb Line, Pedestrian Overhead Bridge/Underpass, Railing, Road Crossing, Road Hump, Road Section Line, Speed Regulating Strip, Street Paint, Traffic Light, Traffic Sign.

## OpenStreetMap, under the ODbL (© OpenStreetMap contributors)
Road names, directions, lane counts, speed limits, building outlines, levels and block numbers, rail line, paths. Fetched through Overpass (`tools/overpass.txt`).

## Music
Classical: Musopen, The Complete Chopin Collection, CC0 1.0 (https://archive.org/details/musopen-chopin), eight tracks re-encoded with even loudness. Everything else: composed and synthesised by `tools/music.py`, no samples. The list is `src/tracks.js`. Nobody has listened to it yet: it was checked by measuring loudness, clipping, gaps and clicks.

## ambientCG, CC0
Asphalt031, Asphalt023S, Concrete034, Grass001, PaintedPlaster017, Bark012. Leaves, signs, road markings, HDB fronts and the car are drawn or modelled by scripts in `tools/`.

## Facts checked against the data
- No-left-turn, no-right-turn and no-straight-on signs in OpenStreetMap: 57 ways through junctions are closed to traffic for them
- LTA bollards inside the map are solid
- Woodlands Avenue 3 is 60 km/h, mostly three lanes each way. Woodlands Avenue 1 here is 40 km/h. Streets 11, 12, 31 and 32 are 50 km/h.
- Woodlands Avenue 2, east of this stage, is the road that leads onto the SLE.
- The map is 4.2 by 2 km, from Marsiling and Admiralty Road to Admiralty MRT: 82 km of mapped carriageway (each side of a divided road counted), 67 named roads, 89 junctions with traffic lights.
- 96.1% of the length of mapped road centrelines falls on the road surface built from LTA kerbs. The rest runs a metre or so beside it where OpenStreetMap draws the line at the edge.

## Guessed, because the data does not say
- **The expressway drive.** Flyover outlines, lane lines, signs and which road is above which come from the data. Their heights do not: decks are drawn 6.4 m above the road below, ramps climb at under 6 %, and all other ground is flat. Bridge pillars, side walls and the frames that hold the green signs are our own. Sign words come from OpenStreetMap's exit names and numbers where the LTA sign list only says that a sign stands there.
- Landmarks (`tools/landmarks.mjs`): the buildings stand on their real outlines, but colours, bands, arches, the minaret's height and place, the garden steps, the lookout tower, the dragon, the dinosaurs and where each name sign hangs are my own simple versions. Names are plain text; no logo or shop artwork is used, and no place is connected with this game.
- Stopping places (`tools/stops.mjs`): the nearest marked space or kerb without yellow or zigzag lines, away from junctions, crossings and bus stops. Which spaces are open to visitors in real life is not known, so follow the signs there.
- Lanes (`tools/nudge.mjs`): where a computed lane ran over a kerb or divider it is moved back onto the tarmac.
- The reasons for each trip, the people in them and their opening times are made up.
- Public holidays: the bus lane tip knows weekdays and weekends, but not public holidays
- When pedestrians get a green man (only while that road's own traffic is held at red)
- Traffic light timing and phase order, and which approach a right-turn arrow serves
- How long the green man lasts. The flashing time is the crossing's length at 1.2 m/s, and the car phases follow from it
- Every parked car and painted bay in the open car parks (they are placed along OpenStreetMap's car park lanes), and who stands waiting at bus stops, stations and blocks
- Which corners buses and lorries use. They keep off corners where, by calculation, a wheel would touch the kerb or the wrong side of the road
- Tree positions on verges, tree species and size
- Height of 757 of the 1898 buildings with no level count in OpenStreetMap
- Building colours, fronts and which side has the corridor
- Wording on green direction signs, and 53 signs left out because their face is unclear
- Sat-nav: how long each stretch takes, the curve of U-turns through the middle of the road, and where the driving line runs on side roads the other traffic does not use. Routes follow OpenStreetMap's turn bans and LTA's signs; a sign missing from the data is missing here too
- Which painted parking space each place's route ends at
- Flat ground: no height data was used
- 191 of the pedestrian lamps. The data has no lamp facing the people at those crossing ends, so we added one, on the same post where there is one. Ten crossings that ran beside another from the same post are left out
- The red and green figures are our own drawing. LTA says countdown timers stand at busy junctions and by schools ([source](https://lta.gov.sg/content/ltagov/en/getting_around/driving_in_singapore/intelligent_transport_systems/signalised_pedestrian_crossing.html)); which crossings have one, that the seconds start with the flashing green figure, and where they sit on the lamp are our guess
- 306 paved landings where a crossing comes out on a grass verge in the data, and 143 gaps in hedges there
- 32 street lamps moved a few metres, because our lanes ran on both sides of them
- Which streets are too tight for buses and lorries: worked out from the shape of the road, not from signs
- MRT station, overhead bridge and bus shelter shapes, lamp types, width of road humps
- Lights for two sides of the Avenue 2 and Avenue 7 junction: the data shows none there, so they were added
- How many cars and people are about at each hour, what they look like, and which way they go. Their lanes come from the real road lines. Lane changes are rare: mostly where roads widen or narrow, and out of bus lanes in their hours
- One field near Marsiling MRT had a missing kerb, so the road edge there is drawn from lane lines
