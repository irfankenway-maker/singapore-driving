# Where each driving tip comes from

Sources: Singapore Traffic Police, *Basic Theory of Driving* (`bt-eng-24126.pdf`) and *Final Theory of Driving* (`ft-eng-2126-revised.pdf`), downloaded from police.gov.sg on 27 December 2026. Tips are in our own words. No handbook text or pictures are in the game. Pages are the printed page numbers of the Basic Theory handbook.

| Tip in the game | What the handbook says, in short | Page |
|---|---|---|
| Bus lane / Bus lane in use | Rule 54: keep out of normal bus lanes on weekdays, 7.30 to 9.30 am and 5 to 8 pm. A broken yellow line lets you cross to turn. Hours also checked against LTA's site on 27 December 2026 | 40 |
| Turning here? Signal now / Next time, signal earlier | Rule 87: turning left, keep left and signal in good time. Rule 131: check blind spots | 53, 60 |
| Keep left | Rule 68: keep to the left lane of a two-lane carriageway except to overtake. Slow vehicles keep left | 50, 52 |
| Red light ahead / That light was red | Section 58: red means stop | 44 |
| Amber means stop | Section 58: stop unless too close to the line to stop safely | 44 |
| Green light | Section 58: look both ways before going | 44 |
| Ease off a little (speed) | Rule 79: 50 km/h unless a sign says otherwise | 52 |
| 40 km/h zone (Silver Zone) | Rules 231 to 234: special care for older pedestrians | 76 |
| Leave more space | The three-second rule | 62 |
| Turning right: give way | Rule 82(b): turning right gives way to traffic going straight; the penalty table lists failing to give way to oncoming traffic at a controlled junction | 53 |
| Yellow box | Rule 94: do not enter and cause obstruction, even on green | 55 |
| Someone is crossing | Marking (d): stop for people crossing or about to | 35 |
| Zebra crossing | Marking (d): slow down and stop for people crossing or about to | 35 |
| Road hump | "Road hump ahead" sign | 17 |
| Headlights on | Rule 104: on from 7 pm to 7 am | 57 |
| Raining: headlights on | Rule 109: on in daytime rain or poor visibility. Rule 184: wet stopping distance is about twice as long | 58, 65 |

These tips are the game's own guidance and do not cite a page: "Hold the brake, then choose D", "Release the brake to roll", "Back onto the road", "Nice stop", "You are facing oncoming traffic", "This road opens in a later stage".

Handbooks change. Check the current edition before a real test.

The expressway tips (joining, keeping left, overtaking, leaving) are general good practice in our own words, resting on the keep-left rule above. Read the official Final Theory handbook for the full rules.

## Lessons, questions and mock tests

Each question in `src/learndata.js` ends with where its rule is: B is the page in *Basic Theory of Driving*, F the page in *Final Theory of Driving*, D the page below. Signs are our own drawings. Every page number was looked up again in both handbooks on 28 December 2026.

- **Demerit points from 1 January 2027 (D)**: suspension at 18 points within 24 months (24 before), and new drivers lose the licence at 12 points in the first year (13 before). Singapore Police Force, 31 July 2026: https://www.police.gov.sg/media-hub/news/2026/07/20260731_tightening_of_the_driver_improvement_points
- The handbooks we used were printed before the 2027 change, so where they give other demerit limits, the police page above is the one the game follows.
- **Holding a phone (question c1)**: an offence while the vehicle is moving, whether or not the phone is in use, since 1 December 2026. A phone in a holder is allowed. Ministry of Home Affairs: https://www.mha.gov.sg/media-room/newsroom/commencement-of-amendments-to-the-road-traffic-act/
- **Alcohol limit (question c3)**: 80 mg in 100 ml of blood (35 micrograms in 100 ml of breath) until 28 February 2027, then 30 mg (15 micrograms). Singapore Police Force, 8 December 2026: https://www.police.gov.sg/media-hub/news/2026/12/20261208_national_road_safety_campaign_and_anti_drink_drive_campaign_2026 . After 1 March 2027, take the old limit out of the answer.
- **Bus lane hours**: Monday to Friday, 7.30 to 9.30 am and 5 to 8 pm, not on public holidays. OneMotoring, driving rules.
- **Penalties in force**: https://www.police.gov.sg/Knowledge-Hub/Traffic/Traffic-Matters/Penalties-for-Traffic-Offences
- **Mock driving test**: the Final Theory handbook (page 108) says the real test gives 2 to 10 points for a mistake, and that a serious mistake ends it. It does not give the points for each mistake or the total allowed. The points on our sheet and our limit of 18 are the game's own.
- **Mock theory test**: 20 questions, 18 right to pass, no clock. This is the game's own format, not the official one.
- What we could not confirm on an official page: how many questions the real theory tests have, their pass marks, and the exact limit in the practical test.

### Changes in 2026 and 2027, checked on 28 December 2026

We looked for rules newer than the handbooks on police.gov.sg, mha.gov.sg, lta.gov.sg and OneMotoring, and compared them with every question and tip.

- **Enhanced School Zones (question s9)**: the lower limit has applied all day, not only at set times, since 1 January 2026. LTA: https://www.lta.gov.sg/content/ltagov/en/getting_around/driving_in_singapore/driving_rules_and_regulations.html . The 40 km/h figure: https://www.mha.gov.sg/media-room/newsroom/friendlier-and-safer-walk-cycle-ride-journeys/ . The limits in the game come from the map data. On 28 December 2026 we compared them with the LTA School Zone dataset (data.gov.sg, `d_abf023b38d9bc451484e3d67b562bc5c`). All 14 zones in the game already had 40 km/h on their roads. Only short edges, 2 to 34 metres long, still said 50, and there the game now uses 40 up to the edge of the zone.
- **Same as before**: 50 km/h unless a sign says otherwise, and Silver Zones at 30 or 40 km/h (same LTA page, updated 1 December 2026). Bus lane hours: https://onemotoring.lta.gov.sg/content/onemotoring/home/driving/road_safety_and_vehicle_rules/driving-rules.html
- **ERP from 1 January 2027**: charging moves from gantries to on-board units, and the vehicle owner pays missed charges. The game has no ERP charges and no question about them. LTA: https://www.lta.gov.sg/content/ltagov/en/newsroom/2026/9/news-releases/new-road-markings-signs-erp-2-transition-oct-26.html
- **Still to come, early 2027**: the rest of the 2026 Road Traffic Act changes, on alcohol and drugs. Ministry of Home Affairs, linked at question c1 above. Check again then.
- **No newer official page found**: headlight hours, seat belts and the 1.35 m rule, following distance, passing distance for cyclists, roundabouts and right turns. For these the game follows the handbooks.
