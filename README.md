# Our world atlas

An illustrated world map for primary school, made for smart boards and iPads. Years 1–3 have pictures and a game; years 4–6 have ten maps of facts and figures.

- **Continents** or **Countries** on the red cover colours in the map.
- Tap a continent to fly there and see its countries.
- Tap a country to see a famous place, an animal, a food, how many people live there and the language.
- Tap any picture to make it fill the screen. **Read to me** reads the page aloud.
- **Can you find…?** is a game for the whole class: five continents, countries or animals to find. The animals are in `HOMES` in `js/content.js`; each comes from one continent only.
- Every page has its own link, for example `#africa` or `#cyprus`.

## Years 4–6

Tap **Years 4–6** on the cover. The ten maps are income, population, climate, biomes, mountains and rivers, earthquakes, tectonic plates, products, renewable energy and life expectancy.

- Tap a colour in the key to show only those countries. **About this map** explains it, with questions to talk about and the source.
- On the biomes map, tapping a colour also opens a page about that biome.
- Tap a country for its page, and **Compare with another country** to see two side by side.
- The income map can be switched between euros and dollars. Euros come from the World Bank's own exchange rate for the year.
- **Globe lines** shows the Equator, the Tropics, the polar circles and the Prime Meridian.
- Each map has its own link, for example `#climate` or `#income/cyprus`.

The words are in `js/upper.js`. The figures are in `data/upper.json`, which is made from the sources, never typed in: run `python3 tools/build-upper.py FOLDER` with an empty folder (plus `koppen.png`, see the top of that file) once a year to bring them up to date, then `npm run plates`. Figures older than 2021 are shown as "No data". The World Bank's income figure for Cyprus covers the area controlled by the Republic of Cyprus; its population figure covers the whole island.

## Changing the words

The text for years 1–3 is in `js/content.js`, one line per country. Edit it and reload the page.

## Running it

It is a plain web page with no build step. Any web host works. On a computer: `npm start`, then open http://localhost:8000.

## Files

| Path | What it is |
| --- | --- |
| `js/content.js` | The words for every continent and country |
| `js/atlas.js`, `css/atlas.css` | The map, the zoom and the look |
| `data/pictures.json` | Pictures, made by `npm run art` from `tools/build-art.mjs` |
| `data/plates/` | The world and continents as ready-made pictures, for a smooth zoom on slow boards. Run `npm run plates` after changing borders or colours (needs Playwright) |
| `data/flags.webp` | Flags, made by `npm run flags` |
| `data/map.json` | Borders, made by `npm run map` from `tools/build-map.mjs` |

Run `npm install` before any build command.

## How borders are shown

Cyprus is drawn as one island. Crimea is drawn in Ukraine and Western Sahara is separate from Morocco, as the United Nations lists them. Somaliland is part of Somalia. Russia is split between Europe and Asia at the Ural Mountains. These choices are at the top of `tools/build-map.mjs`.

The capital line is left out for Israel and Palestine, because the status of Jerusalem is disputed. Change this in `CAPITALS` in `js/content.js`.

## Credits

Map animals: cut out of Pexels photographs by `tools/build-animals.py` (Pexels licence). Drawn animals, foods and some scenery: [OpenMoji](https://openmoji.org), CC BY-SA 4.0, recoloured. Pictures in `data/pictures.json` that use them are under the same licence. Borders: Natural Earth (public domain). Flags: flag-icons (MIT). Capitals and languages: mledoze/countries (ODbL). Fonts: Andika and IM Fell DW Pica (SIL Open Font Licence).

## Tectonic plates and fact files

`js/earth.js` holds the plates, plate boundaries, Ring of Fire, in-depth fact files and key vocabulary. `tools/build-tectonics.py` makes `data/tectonics.json`, and `tools/build-plates.mjs` draws the ready-made world pictures. Volcano photos are in `photos/volcanoes/`.

## Luggage labels (`labels/`)

A second, separate website for Years 1 to 6. Pupils deliver suitcases by reading a vintage luggage label and finding the place on the map. It is plain HTML, CSS and JavaScript: open `labels/index.html`.

- `words.js`: feedback wording, clues, continent colours, the Years 3 and 4 country list, and the places that are never asked (`NOT_ASKED`).
- `app.js`: the map, labels and screens. `world.js` holds the borders and facts, and is made by `tools/build-world.mjs`.
- `tools/bundle.mjs` puts everything in one file for trying it out.
- Labels collected are kept on the device only. Nothing is typed and no personal information is asked for.

Sources and licences: borders and sea names from Natural Earth (public domain); country facts from mledoze/countries (ODbL), with capitals checked against Natural Earth and flags compared with a second set; flags from flag-icons (MIT); airport codes from OurAirports (public domain); icons from Lucide (ISC); Andika, Rokkitt and Patrick Hand typefaces (Open Font Licence).

## Activities

`js/activities.js` and `css/activities.css` hold the activities that open over the atlas: build a volcano, challenge cards, oceans and seas, compass journeys, day and night, Aphrodite's Rock and the whale splash. Their pictures are in `data/acts/` and load only when an activity is opened.

In Build a volcano, `VOLC` holds the words, photographs and number of eruptions for each of the four types, and `vlayers` works out the layers that each eruption leaves. `LAVAS` holds the three types of lava and `HOW` the six steps of an eruption. Lava temperatures and silica are from the US Geological Survey. `SHAKES` holds the example earthquake strengths for the seismograph, and `SCALE` the words for each magnitude. The wind comes from the compass: west is on the left. Its photographs are in `photos/volcanoes/` (Pexels licence).

The photographs of Aphrodite's Rock (`photos/CYP-place.jpg`, `data/acts/rock/` and `data/acts/menu/rock.webp`) are private, so they are on the published page but not in this repository. Do not remove them from the published page when updating it.
