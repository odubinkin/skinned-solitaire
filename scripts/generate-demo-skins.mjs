import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const suits = [
  { id: "hearts", short: "H", symbol: "\u2665", color: "#d4452f" },
  { id: "diamonds", short: "D", symbol: "\u2666", color: "#d4452f" },
  { id: "clubs", short: "C", symbol: "\u2663", color: "#1b1b1b" },
  { id: "spades", short: "S", symbol: "\u2660", color: "#1b1b1b" },
];
const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

function classicSvg(rank, suit) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170">
  <rect width="120" height="170" rx="14" fill="#f5f1e8"/>
  <rect x="6" y="6" width="108" height="158" rx="12" fill="#ffffff" stroke="#1b1b1b" stroke-width="2"/>
  <text x="14" y="26" font-family="'Georgia', serif" font-size="16" fill="${suit.color}">${rank}${suit.symbol}</text>
  <text x="60" y="95" font-family="'Georgia', serif" font-size="42" text-anchor="middle" fill="${suit.color}">${suit.symbol}</text>
  <text x="106" y="154" font-family="'Georgia', serif" font-size="16" text-anchor="end" fill="${suit.color}" transform="rotate(180 106 154)">${rank}${suit.symbol}</text>
</svg>`;
}

function sunsetSvg(rank, suit) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffb57e"/>
      <stop offset="50%" stop-color="#ff7d6c"/>
      <stop offset="100%" stop-color="#4f4db0"/>
    </linearGradient>
  </defs>
  <rect width="120" height="170" rx="14" fill="#13141a"/>
  <rect x="5" y="5" width="110" height="160" rx="12" fill="url(#g)"/>
  <path d="M10 45 L110 45" stroke="#1d1330" stroke-width="2" opacity="0.35"/>
  <text x="14" y="28" font-family="'Trebuchet MS', sans-serif" font-size="14" fill="#1d1330">${rank}${suit.symbol}</text>
  <text x="60" y="105" font-family="'Trebuchet MS', sans-serif" font-size="44" text-anchor="middle" fill="#1d1330">${suit.symbol}</text>
  <text x="106" y="154" font-family="'Trebuchet MS', sans-serif" font-size="14" text-anchor="end" fill="#1d1330" transform="rotate(180 106 154)">${rank}${suit.symbol}</text>
</svg>`;
}

function backSvg(theme) {
  const gradient = theme === "classic" ? "#1f2f43" : "#4f4db0";
  const accent = theme === "classic" ? "#f1c14f" : "#ffb57e";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170">
  <rect width="120" height="170" rx="14" fill="${gradient}"/>
  <rect x="6" y="6" width="108" height="158" rx="12" fill="none" stroke="${accent}" stroke-width="2"/>
  <path d="M20 30 L100 140 M100 30 L20 140" stroke="${accent}" stroke-width="2" opacity="0.6"/>
  <circle cx="60" cy="85" r="24" fill="none" stroke="${accent}" stroke-width="2" opacity="0.8"/>
</svg>`;
}

async function writeSkin(theme, name, svgFn) {
  const dir = join("public/skins", theme);
  await mkdir(dir, { recursive: true });
  const cards = {};
  for (const suit of suits) {
    for (const rank of ranks) {
      const key = `${rank}${suit.short}`;
      const file = `${key}.svg`;
      cards[key] = file;
      await writeFile(join(dir, file), svgFn(rank, suit));
    }
  }
  await writeFile(join(dir, "back.svg"), backSvg(theme));
  const skin = {
    id: theme,
    name,
    cardWidth: 120,
    cardHeight: 170,
    back: "back.svg",
    cards,
  };
  await writeFile(join(dir, "skin.json"), JSON.stringify(skin, null, 2));
}

await writeSkin("classic", "Classic Noir", classicSvg);
await writeSkin("sunset", "Sunset Lines", sunsetSvg);
