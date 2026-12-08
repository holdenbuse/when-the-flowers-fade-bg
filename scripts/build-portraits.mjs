import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

/*
 * Writes every placeholder illustration the interface uses and the art manifest.
 * Replace any file under public/art with final artwork at the same path; no component changes are needed.
 */

const source = readFileSync(new URL("../content/enemies/catalog.ts", import.meta.url), "utf8");
const enemies = [...source.matchAll(/enemy\("([^"]+)", "([^"]+)", \d+, "([^"]+)"/g)].map((match) => ({
  id: match[1],
  name: match[2],
  family: match[3],
  artKey: `enemy-${match[1].toLowerCase()}`,
}));
enemies.push({ id: "boss", name: "Hollow King", family: "royal", artKey: "boss-hollow-king", boss: true });

const characters = [
  { id: "orin", name: "Orin", sky: ["#3a2350", "#0f1a18"], rim: "#f1d38f", cloth: "#2c3f5c", skin: "#e9c9a6", hair: "#e8cf8e", style: "short" },
  { id: "rowan", name: "Rowan", sky: ["#2b2f22", "#0d1410"], rim: "#e3a95a", cloth: "#4a3b2a", skin: "#c99a74", hair: "#3a2a1c", style: "short" },
  { id: "mira", name: "Mira", sky: ["#2a2f52", "#0f1222"], rim: "#c9b8ee", cloth: "#3b3366", skin: "#efd6c4", hair: "#e6e4ef", style: "long" },
  { id: "tilly", name: "Tilly", sky: ["#4a3420", "#16120c"], rim: "#ffd27a", cloth: "#6b4a2a", skin: "#f0caa2", hair: "#e9b85c", style: "long" },
  { id: "white-prince", name: "White Prince", sky: ["#2a3a4a", "#0d141a"], rim: "#e8f0ff", cloth: "#d9d2c0", skin: "#f1d8c0", hair: "#efe8d6", style: "short" },
  { id: "arthur", name: "Arthur", sky: ["#3c1a26", "#120a0c"], rim: "#e09a6a", cloth: "#5a2430", skin: "#d8ab88", hair: "#2a1a14", style: "long" },
  { id: "old-stranger", name: "Old Stranger", sky: ["#26302c", "#0b100e"], rim: "#b8c7a0", cloth: "#3a3f38", skin: "#c9a88c", hair: "#cfcbc2", style: "hood" },
];

const families = {
  nature: { glow: "#6f9a52", deep: "#16261a", accent: "#d79ab6" },
  crystal: { glow: "#7fc3d6", deep: "#0f1e28", accent: "#c8b4f0" },
  spirit: { glow: "#b3a6d9", deep: "#18142a", accent: "#e6e0ff" },
  royal: { glow: "#d9a95a", deep: "#2a1214", accent: "#f0d58f" },
  fading: { glow: "#9b8fa8", deep: "#141218", accent: "#d8d0e0" },
};

function seeded(text) {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function stars(rand, count, width, height) {
  let out = "";
  for (let i = 0; i < count; i += 1) {
    out += `<circle cx="${(rand() * width).toFixed(1)}" cy="${(rand() * height).toFixed(1)}" r="${(rand() * 1.4 + 0.3).toFixed(2)}" fill="#fff" opacity="${(rand() * 0.6 + 0.2).toFixed(2)}"/>`;
  }
  return out;
}

function lily(x, y, scale, rotate = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">
    <path d="M0 0C-6-18-4-36 6-50 12-34 10-16 0 0z" fill="#f6efe2"/>
    <path d="M0 0C-18-8-34-6-46 6-30 14-14 12 0 0z" fill="#efe5d4"/>
    <path d="M0 0C18-6 34-2 44 12 28 18 12 14 0 0z" fill="#ece0cc"/>
    <path d="M0 0C-12 10-16 26-10 40 2 30 4 14 0 0z" fill="#e4d6be"/>
    <path d="M0 0C-3-6-3-10 0-14" stroke="#e7b9c8" stroke-width="4" fill="none"/>
    <circle cx="2" cy="-20" r="2.6" fill="#b0642e"/><circle cx="16" cy="-10" r="2.6" fill="#b0642e"/>
  </g>`;
}

function wisteria(x, y, scale) {
  const blossoms = [[0, 0, 7], [-8, 9, 6], [8, 10, 6], [-3, 19, 5.6], [6, 24, 5], [-6, 30, 4.6], [2, 38, 4], [-2, 46, 3.2], [1, 53, 2.6]];
  return `<g transform="translate(${x} ${y}) scale(${scale})">${blossoms
    .map(([bx, by, r], i) => `<circle cx="${bx}" cy="${by}" r="${r}" fill="${i % 2 ? "#b597d6" : "#8e6fb8"}"/>`)
    .join("")}</g>`;
}

function characterSvg(character) {
  const rand = seeded(character.id);
  const [skyTop, skyBottom] = character.sky;
  const hair = {
    short: `<path d="M104 132c-4-46 26-74 46-74s52 26 46 74c-8-22-22-34-46-36-22 2-38 14-46 36z" fill="${character.hair}"/>`,
    long: `<path d="M98 210c-16-60-6-150 52-152 58 2 68 92 52 152-6-40-10-80-20-96-12-12-50-12-64 0-10 16-14 56-20 96z" fill="${character.hair}"/>`,
    hood: `<path d="M84 230c-6-90 14-176 66-178 52 2 72 88 66 178-12-60-24-100-66-104-42 4-54 44-66 104z" fill="${character.cloth}"/><path d="M98 120c10-40 30-56 52-56s42 16 52 56" fill="none" stroke="${character.rim}" stroke-width="2" opacity=".5"/>`,
  }[character.style];
  const beard = character.style === "hood" ? `<path d="M128 176c6 30 14 44 22 46 8-2 16-16 22-46-8 8-14 10-22 10s-14-2-22-10z" fill="${character.hair}"/>` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" role="img" aria-label="${character.name} placeholder portrait">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/></linearGradient>
    <radialGradient id="halo" cx=".5" cy=".38" r=".5"><stop offset="0" stop-color="${character.rim}" stop-opacity=".55"/><stop offset="1" stop-color="${character.rim}" stop-opacity="0"/></radialGradient>
    <linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${character.cloth}"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient>
  </defs>
  <rect width="300" height="400" fill="url(#sky)"/>
  ${stars(rand, 40, 300, 220)}
  <circle cx="${220 + rand() * 30}" cy="${60 + rand() * 20}" r="26" fill="#f6e7c0" opacity=".85"/>
  <path d="M0 300l30-30 20 10 20-50 14 20 16-40 16 40 14-20 22 60 30-20 30 30 40-20 48 30v90H0z" fill="#0b120e" opacity=".75"/>
  <rect width="300" height="400" fill="url(#halo)"/>
  <path d="M20 400V150a130 130 0 0 1 260 0v250" fill="none" stroke="#c9a35a" stroke-width="3" opacity=".55"/>
  ${hair}
  <path d="M60 400c4-70 40-110 90-112 50 2 86 42 90 112z" fill="url(#cloth)"/>
  <path d="M60 400c4-70 40-110 90-112 50 2 86 42 90 112" fill="none" stroke="${character.rim}" stroke-width="2.5" opacity=".7"/>
  <path d="M132 250h36v46c-6 6-30 6-36 0z" fill="${character.skin}"/>
  <ellipse cx="150" cy="168" rx="44" ry="56" fill="${character.skin}"/>
  <path d="M108 160c4-30 22-48 42-48s38 18 42 48" fill="none" stroke="${character.rim}" stroke-width="2" opacity=".5"/>
  ${character.style === "hood" ? "" : `<path d="M106 150c6-36 24-58 44-58s38 22 44 58c-10-20-24-30-44-30s-34 10-44 30z" fill="${character.hair}"/>`}
  ${beard}
  <path d="M132 168q6-4 12 0M156 168q6-4 12 0" stroke="#3a2618" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M142 198q8 4 16 0" stroke="#8a4a3a" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${wisteria(34, 18, 1.4)}${wisteria(268, 10, 1.2)}
  ${lily(48, 372, 0.85, -20)}${lily(258, 380, 0.75, 25)}
  <rect x="86" y="380" width="128" height="16" rx="3" fill="#1d0c22" opacity=".8" stroke="#c9a35a" stroke-dasharray="3 2"/>
  <text x="150" y="392" text-anchor="middle" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="#f2e5c6">PLACEHOLDER ART</text>
</svg>`;
}

function emblem(family, rand, boss) {
  const f = families[family];
  if (boss) {
    return `<path d="M44 86l12-30 12 18 12-26 12 26 12-18 12 30z" fill="none" stroke="${f.accent}" stroke-width="4"/>
      <ellipse cx="80" cy="118" rx="30" ry="34" fill="#0a0608" stroke="${f.glow}" stroke-width="2"/>
      <ellipse cx="68" cy="114" rx="7" ry="9" fill="${f.glow}" opacity=".8"/><ellipse cx="92" cy="114" rx="7" ry="9" fill="${f.glow}" opacity=".8"/>`;
  }
  const r = 0.85 + rand() * 0.3;
  switch (family) {
    case "nature":
      return `<g transform="translate(80 108) scale(${r})"><path d="M0 50C-4 10 4-20 0-50" stroke="#4b6a33" stroke-width="5" fill="none"/>
        <path d="M0 10c-20-6-30-20-30-36 18 4 28 16 30 36zM0-6c20-6 30-20 30-36-18 4-28 16-30 36z" fill="${f.glow}"/>
        <path d="M-14 30l-10-6M14 22l10-6M-10 -20l-10-4" stroke="${f.glow}" stroke-width="3"/>
        <circle cy="-52" r="12" fill="${f.accent}"/><circle cy="-52" r="5" fill="#f6e1ea"/></g>`;
    case "crystal":
      return `<g transform="translate(80 112) scale(${r})"><path d="M0-56L18-10 0 44-18-10z" fill="${f.glow}" opacity=".9"/>
        <path d="M-26-30L-12 0-24 34-38 0z" fill="${f.accent}" opacity=".85"/><path d="M26-26L38 4 26 36 14 4z" fill="${f.accent}" opacity=".75"/>
        <path d="M0-56L0 44M-18-10H18" stroke="#fff" stroke-width="1.2" opacity=".6"/></g>`;
    case "spirit":
      return `<g transform="translate(80 110) scale(${r})"><path d="M0-50c26 0 36 26 32 50-4 22 6 34 10 44-12-4-18-10-24-6-6 6-12 10-18 10s-12-4-18-10c-6-4-12 2-24 6 4-10 14-22 10-44C-36-24-26-50 0-50z" fill="${f.glow}" opacity=".85"/>
        <ellipse cx="-11" cy="-14" rx="6" ry="9" fill="${f.deep}"/><ellipse cx="11" cy="-14" rx="6" ry="9" fill="${f.deep}"/></g>`;
    case "royal":
      return `<g transform="translate(80 110) scale(${r})"><path d="M-34-20l14 14 20-30 20 30 14-14-6 40h-56z" fill="${f.glow}"/>
        <path d="M-30 26h60v34l-30 14-30-14z" fill="#5a1d24" stroke="${f.accent}" stroke-width="2"/>
        <path d="M0 34l6 10-6 10-6-10z" fill="${f.accent}"/></g>`;
    default:
      return `<g transform="translate(80 110) scale(${r})"><path d="M0 40C-30 20-36-14-6-50 0-20 26-6 0 40z" fill="${f.glow}" opacity=".75"/>
        ${Array.from({ length: 9 }, (_, i) => `<circle cx="${(12 + i * 4).toFixed(0)}" cy="${(-30 + i * 7).toFixed(0)}" r="${(3 - i * 0.25).toFixed(2)}" fill="${f.accent}" opacity="${(0.9 - i * 0.09).toFixed(2)}"/>`).join("")}</g>`;
  }
}

function enemySvg(enemy) {
  const rand = seeded(enemy.artKey);
  const f = families[enemy.family] ?? families.fading;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 200" role="img" aria-label="${enemy.name} placeholder portrait">
  <defs>
    <radialGradient id="g" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${f.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${f.deep}" stop-opacity="1"/></radialGradient>
  </defs>
  <rect width="160" height="200" fill="${f.deep}"/>
  <rect width="160" height="200" fill="url(#g)"/>
  ${stars(rand, 18, 160, 120)}
  <path d="M14 200V70a66 66 0 0 1 132 0v130" fill="none" stroke="#c9a35a" stroke-width="2" opacity=".45"/>
  <path d="M0 170c30-14 50-6 80-14s52 6 80-4v48H0z" fill="#000" opacity=".45"/>
  ${emblem(enemy.family, rand, enemy.boss)}
  <text x="80" y="190" text-anchor="middle" font-family="Georgia, serif" font-size="9" letter-spacing="2" fill="#f2e5c6" opacity=".85">PLACEHOLDER</text>
</svg>`;
}

function castleScene() {
  const rand = seeded("castle-night");
  const towers = [
    [640, 300, 46, 260], [700, 220, 40, 340], [760, 170, 52, 400], [830, 240, 44, 330], [890, 300, 38, 270], [580, 360, 34, 210], [950, 350, 32, 220],
  ];
  const windows = Array.from({ length: 34 }, () => {
    const t = towers[Math.floor(rand() * towers.length)];
    return `<rect x="${(t[0] + 8 + rand() * (t[2] - 18)).toFixed(0)}" y="${(t[1] + 40 + rand() * (t[3] - 80)).toFixed(0)}" width="5" height="9" rx="2" fill="#ffd27a" opacity="${(0.55 + rand() * 0.45).toFixed(2)}"/>`;
  }).join("");
  const blossoms = Array.from({ length: 70 }, () => `<circle cx="${(rand() * 1600).toFixed(0)}" cy="${(700 + rand() * 260).toFixed(0)}" r="${(10 + rand() * 26).toFixed(0)}" fill="${rand() > 0.5 ? "#c98fb4" : "#a77bbd"}" opacity="${(0.35 + rand() * 0.4).toFixed(2)}"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Placeholder illustration of a moonlit castle among blossoming hills">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1236"/><stop offset=".55" stop-color="#4b2f5e"/><stop offset="1" stop-color="#1c2a22"/></linearGradient>
    <radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3cf"/><stop offset=".7" stop-color="#f0d699"/><stop offset="1" stop-color="#f0d699" stop-opacity="0"/></radialGradient>
    <radialGradient id="moonglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f6e2a6" stop-opacity=".45"/><stop offset="1" stop-color="#f6e2a6" stop-opacity="0"/></radialGradient>
    <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b79ad8" stop-opacity="0"/><stop offset="1" stop-color="#b79ad8" stop-opacity=".35"/></linearGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#sky)"/>
  ${stars(rand, 160, 1600, 600)}
  <circle cx="1120" cy="230" r="320" fill="url(#moonglow)"/>
  <circle cx="1120" cy="230" r="130" fill="url(#moon)"/>
  <path d="M0 640c180-80 320-60 460-110s300-40 420 10 260 20 380-30 240-10 340 40v450H0z" fill="#22324a" opacity=".7"/>
  <path d="M0 720c200-60 360-30 520-70s340 0 480 30 300-10 600-60v380H0z" fill="#17241e"/>
  <g fill="#0e1712">
    ${towers.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/><path d="M${x - 6} ${y}L${x + w / 2} ${y - w * 1.6}L${x + w + 6} ${y}z"/>`).join("")}
    <rect x="560" y="470" width="420" height="220"/>
    <path d="M980 600h420v30H980z"/>
    ${[1020, 1110, 1200, 1290].map((x) => `<path d="M${x} 630h70v120h-10a25 25 0 0 0-50 0h-10z"/>`).join("")}
  </g>
  ${windows}
  <rect x="0" y="600" width="1600" height="400" fill="url(#mist)"/>
  ${blossoms}
  <path d="M0 860c240-40 520-20 800 0s560 10 800-20v160H0z" fill="#0c1410"/>
</svg>`;
}

function archiveScene() {
  const rand = seeded("archive");
  const shelves = Array.from({ length: 5 }, (_, s) => {
    const x = 120 + s * 280;
    const books = Array.from({ length: 26 }, (_, i) => {
      const row = Math.floor(i / 13);
      const bx = x + 14 + (i % 13) * 16;
      const h = 60 + rand() * 30;
      return `<rect x="${bx}" y="${360 + row * 140 + (100 - h)}" width="13" height="${h.toFixed(0)}" fill="${["#5a2430", "#2c4734", "#3b1942", "#6d5327", "#2a3a4a"][Math.floor(rand() * 5)]}"/>`;
    }).join("");
    return `<path d="M${x} 860V300a120 120 0 0 1 240 0v560z" fill="#120d0a" stroke="#6d5327" stroke-width="4"/>${books}<path d="M${x} 460h240M${x} 600h240" stroke="#6d5327" stroke-width="6"/>`;
  }).join("");
  const motes = Array.from({ length: 60 }, () => `<circle cx="${(rand() * 1600).toFixed(0)}" cy="${(rand() * 900).toFixed(0)}" r="${(1 + rand() * 3).toFixed(1)}" fill="#f6e2a6" opacity="${(0.3 + rand() * 0.6).toFixed(2)}"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Placeholder illustration of an ancient candlelit archive">
  <defs>
    <radialGradient id="warm" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#6b4a22"/><stop offset="1" stop-color="#0d0a08"/></radialGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#warm)"/>
  ${shelves}
  <path d="M0 860h1600v140H0z" fill="#0a0806"/>
  ${[300, 800, 1300].map((x) => `<rect x="${x - 6}" y="800" width="12" height="60" fill="#efe2c6"/><path d="M${x} 784c8 8 6 16 0 18-6-2-8-10 0-18z" fill="#ffd27a"/><circle cx="${x}" cy="792" r="40" fill="#ffd27a" opacity=".15"/>`).join("")}
  ${motes}
</svg>`;
}

const root = new URL("../public/art/", import.meta.url);
for (const folder of ["enemies", "characters", "scenes"]) mkdirSync(new URL(`${folder}/`, root), { recursive: true });

const manifest = { characters: [], portraits: [], scenes: [] };
for (const character of characters) {
  writeFileSync(new URL(`characters/${character.id}.svg`, root), characterSvg(character));
  manifest.characters.push({ id: character.id, name: character.name, file: `/art/characters/${character.id}.svg`, status: "placeholder" });
}
for (const enemy of enemies) {
  writeFileSync(new URL(`enemies/${enemy.artKey}.svg`, root), enemySvg(enemy));
  manifest.portraits.push({ artKey: enemy.artKey, name: enemy.name, family: enemy.family, file: `/art/enemies/${enemy.artKey}.svg`, status: "placeholder" });
}
writeFileSync(new URL("scenes/castle-night.svg", root), castleScene());
writeFileSync(new URL("scenes/archive.svg", root), archiveScene());
manifest.scenes.push(
  { id: "castle-night", use: "Menu, adventure creation, lobby, and setup backdrops", file: "/art/scenes/castle-night.svg", status: "placeholder" },
  { id: "archive", use: "Library phase", file: "/art/scenes/archive.svg", status: "placeholder" },
);

writeFileSync(
  new URL("manifest.json", root),
  JSON.stringify({
    note: "Original placeholder illustrations. Replace a file at the same path when final artwork is supplied. Family color is not a Fading meter.",
    ...manifest,
  }, null, 2),
);
console.log(`Wrote ${manifest.characters.length} character, ${manifest.portraits.length} enemy, and ${manifest.scenes.length} scene placeholders.`);
