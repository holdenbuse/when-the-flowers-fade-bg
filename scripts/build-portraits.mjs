import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const source = readFileSync(new URL("../content/enemies/catalog.ts", import.meta.url), "utf8");
const enemies = [...source.matchAll(/enemy\("([^"]+)", "([^"]+)", \d+, "([^"]+)"/g)].map((match) => ({
  id: match[1],
  name: match[2],
  family: match[3],
  artKey: `enemy-${match[1].toLowerCase()}`,
}));
enemies.push({ id: "boss", name: "Hollow King", family: "royal", artKey: "boss-hollow-king" });

const families = {
  nature: "#3f6b4e",
  crystal: "#2f6f78",
  spirit: "#7d7594",
  royal: "#7a3e46",
  fading: "#3c3550",
};

function portrait(name, family, artKey) {
  const color = families[family] ?? "#65536f";
  const seed = [...artKey].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200" role="img" aria-label="${name} placeholder portrait">
  <rect width="160" height="200" fill="#f7f1e2"/>
  <rect x="6" y="6" width="148" height="188" fill="none" stroke="#b49b63" stroke-width="4"/>
  <circle cx="80" cy="78" r="${34 + (seed % 8)}" fill="${color}"/>
  <circle cx="80" cy="78" r="${20 + (seed % 6)}" fill="#e1d1ad"/>
  <path d="M80 48 C${96 + (seed % 10)} 62 98 86 80 104 C62 86 ${64 - (seed % 8)} 62 80 48 Z" fill="${color}"/>
  <text x="80" y="168" text-anchor="middle" font-family="Georgia, serif" font-size="14" fill="#263A30">${name}</text>
  <text x="80" y="186" text-anchor="middle" font-family="Georgia, serif" font-size="10" fill="#65536F">Placeholder</text>
</svg>`;
}

mkdirSync(new URL("../public/art/enemies/", import.meta.url), { recursive: true });
const manifest = [];
for (const enemy of enemies) {
  const filename = `${enemy.artKey}.svg`;
  writeFileSync(new URL(`../public/art/enemies/${filename}`, import.meta.url), portrait(enemy.name, enemy.family, enemy.artKey));
  manifest.push({
    artKey: enemy.artKey,
    name: enemy.name,
    family: enemy.family,
    file: `/art/enemies/${filename}`,
    status: "placeholder",
  });
}
writeFileSync(
  new URL("../public/art/manifest.json", import.meta.url),
  JSON.stringify({
    note: "Original geometric placeholders. Replace a file in public/art/enemies when final portrait art is supplied. Family color is not a Fading meter.",
    portraits: manifest,
  }, null, 2),
);
console.log(`Wrote ${manifest.length} placeholder portraits.`);
