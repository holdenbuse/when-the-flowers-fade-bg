import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import sharp from "sharp";

const families = {
  nature: "#3f6b4e",
  crystal: "#2f6f78",
  spirit: "#7d7594",
  royal: "#7a3e46",
  fading: "#3c3550",
};

function crest(title, color) {
  const label = title.replace(/&/g, "&amp;").slice(0, 22);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768">
    <rect width="768" height="768" fill="#14241c"/>
    <circle cx="384" cy="300" r="180" fill="${color}"/>
    <path d="M180 620c30-120 90-180 204-180s174 60 204 180" fill="${color}"/>
    <text x="384" y="318" text-anchor="middle" font-size="42" fill="#f3e6c4" font-family="Georgia, serif">${label}</text>
  </svg>`);
}

mkdirSync("public/art/characters", { recursive: true });
mkdirSync("public/art/enemies", { recursive: true });
mkdirSync("public/art/bosses", { recursive: true });

for (const file of readdirSync("public/art/characters").filter((name) => name.endsWith(".svg"))) {
  const id = file.replace(/\.svg$/, "");
  await sharp(`public/art/characters/${file}`).resize(768, 1024, { fit: "cover" }).webp({ quality: 80 }).toFile(`public/art/characters/${id}.webp`);
}

const enemySource = readFileSync("content/enemies/catalog.ts", "utf8");
for (const match of enemySource.matchAll(/enemy\("([^"]+)"/g)) {
  const id = match[1];
  const svg = `public/art/enemies/enemy-${id.toLowerCase()}.svg`;
  await sharp(svg).resize(768, 768, { fit: "cover" }).webp({ quality: 80 }).toFile(`public/art/enemies/${id}.webp`);
}

const bossSource = `${readFileSync("content/bosses/catalog.ts", "utf8")}\n${readFileSync("content/bosses/hollow-king.ts", "utf8")}`;
const bosses = [...bossSource.matchAll(/id: "([^"]+)"/g)].map((match) => match[1]).filter((id) => !["high", "mid", "low"].includes(id));
const unique = [...new Set(bosses)];
for (const id of unique) {
  const family = id === "hollow-king" ? "royal" : (bossSource.match(new RegExp(`id: "${id}"[\\s\\S]{0,180}family: "([^"]+)"`)) ?? [])[1] ?? "royal";
  const name = (bossSource.match(new RegExp(`id: "${id}"[\\s\\S]{0,120}name: "([^"]+)"`)) ?? [])[1] ?? id;
  if (id === "hollow-king") {
    await sharp("public/art/enemies/boss-hollow-king.svg").resize(1280, 1280, { fit: "cover" }).webp({ quality: 80 }).toFile("public/art/bosses/hollow-king.webp");
  } else {
    await sharp(crest(name, families[family] ?? families.royal)).resize(1280, 1280).webp({ quality: 80 }).toFile(`public/art/bosses/${id}.webp`);
  }
}
console.log(`Wrote character, enemy, and ${unique.length} boss webp files.`);
