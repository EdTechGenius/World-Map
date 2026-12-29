# Our world atlas

An illustrated world map for lower primary (years 1–3), made for smart boards and iPads.

- **Continents** or **Countries** on the red cover colours in the map.
- Tap a continent to fly there and see its countries.
- Tap a country to see a famous place, an animal, a food, how many people live there and the language.
- Tap any picture to make it fill the screen. **Read to me** reads the page aloud.
- **Can you find…?** is a game for the whole class: five continents, countries or animals to find. The animals are in `HOMES` in `js/content.js`; each comes from one continent only.
- Every page has its own link, for example `#africa` or `#cyprus`.

## Changing the words

All the text is in `js/content.js`, one line per country. Edit it and reload the page.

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
