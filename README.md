# Solitaire (Klondike)

A modern single-player Klondike solitaire built in TypeScript with mouse and touch controls. The game ships with a small stats dashboard and a skin system so new card styles can be added by dropping a directory with SVGs and a JSON map.

## Features

- Drag-and-drop controls for mouse and touch
- Stock, waste, foundations, and tableau logic
- Double-click auto-move to foundations
- Session stats (moves, time, auto moves, win streak)
- Pluggable card skins via `public/skins/<id>/skin.json`

## Project Structure

```
public/
  index.html
  styles.css
  main.js          # build output
  skins/
    index.json     # generated list of skins
    classic/
    sunset/
src/
  main.ts
scripts/
  build-skins.mjs
  generate-demo-skins.mjs
```

## Build

```bash
npm install
npm run build
```

The build step regenerates `public/skins/index.json` and compiles `src/main.ts` into `public/main.js`.

## Run

Serve the `public/` directory with any static server:

```bash
python -m http.server --directory public
```

Then open `http://localhost:8000` in your browser.

## Controls

- Click the stock to draw to the waste
- Drag cards (or stacks) to valid piles
- Double-click a card to send it to a foundation if possible

## Adding a Skin

1. Create a new folder under `public/skins/<skin-id>`.
2. Add `skin.json` and SVG files for all 52 cards plus `back.svg`.
3. Run `npm run generate:skins` to refresh the skin index.

Example `skin.json` shape:

```json
{
  "id": "classic",
  "name": "Classic Noir",
  "cardWidth": 120,
  "cardHeight": 170,
  "back": "back.svg",
  "cards": {
    "AH": "AH.svg",
    "2H": "2H.svg"
  }
}
```

Card keys follow rank + suit short codes: `A,2,...,10,J,Q,K` and `H,D,C,S`.
