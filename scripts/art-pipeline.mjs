import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import sharp from "sharp";

/*
 * Art pipeline for generated artwork.
 *
 *   node scripts/art-pipeline.mjs sprite <source> <out.webp> [height] [green|magenta]
 *     Removes a flat chroma background, trims, and writes a transparent cut-out.
 *     Emerald outfits are generated on magenta so their clothing is not keyed out.
 *   node scripts/art-pipeline.mjs portrait <sprite.webp> <backdrop.webp> <out.webp>
 *     Composes a 768 × 1024 portrait from the upper body of a cut-out over a painted backdrop.
 *   node scripts/art-pipeline.mjs image <source> <out.webp> <width> <height>
 *     Center-crops and resizes an illustration.
 *   node scripts/art-pipeline.mjs batch <jobs.json>
 *     Runs a list of { op, args } jobs.
 *
 * Sources are generated on #00FF00. Hair, glass, and petals keep soft edges because alpha
 * follows how far a pixel is from the key, and the remaining green spill is pulled toward gray.
 */

function ensureDir(file) {
  mkdirSync(dirname(file), { recursive: true });
}

async function keyChroma(source, key = "green") {
  const { data, info } = await sharp(source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const out = Buffer.from(data);
  // The generator does not always paint the exact key, so the backdrop is sampled from the border.
  const samples = [];
  for (let x = 0; x < width; x += 7) samples.push((x) * 4, ((height - 1) * width + x) * 4);
  for (let y = 0; y < height; y += 7) samples.push((y * width) * 4, (y * width + width - 1) * 4);
  const median = (channel) => samples.map((o) => data[o + channel]).sort((a, b) => a - b)[Math.floor(samples.length / 2)];
  const kr = median(0);
  const kg = median(1);
  const kb = median(2);
  for (let i = 0; i < width * height; i += 1) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const distance = Math.sqrt((r - kr) ** 2 + (g - kg) ** 2 + (b - kb) ** 2);
    let alpha = 255;
    if (distance < 48) alpha = 0;
    else if (distance < 120) alpha = Math.round(255 * ((distance - 48) / 72));
    if (alpha > 0 && alpha < 255) {
      const a = alpha / 255;
      out[o] = Math.max(0, Math.min(255, Math.round((r - (1 - a) * kr) / a)));
      out[o + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - a) * kg) / a)));
      out[o + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - a) * kb) / a)));
    }
    const spill = key === "magenta" ? Math.min(out[o], out[o + 2]) - out[o + 1] : out[o + 1] - Math.max(out[o], out[o + 2]);
    // Green-keyed outfits contain no green, so glows that picked up the backdrop are fully neutralised.
    if (key === "green" && out[o + 1] > out[o] && out[o + 1] > out[o + 2]) out[o + 1] = Math.round(Math.max(out[o] * 0.96, out[o + 2]));
    else if (spill > 40 && alpha < 255) out[o] -= Math.round(spill * 0.5);
    out[o + 3] = Math.min(data[o + 3], alpha);
  }
  // Drop isolated specks: a pixel survives only if most of its neighbourhood is opaque.
  const alphaOnly = Buffer.alloc(width * height);
  for (let i = 0; i < width * height; i += 1) alphaOnly[i] = out[i * 4 + 3];
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      if (alphaOnly[i] === 0) continue;
      let solid = 0;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) if (alphaOnly[i + dy * width + dx] > 40) solid += 1;
      if (solid < 3) out[i * 4 + 3] = 0;
    }
  }
  return sharp(out, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

export async function sprite(source, target, height = 900, key = "green") {
  ensureDir(target);
  const keyed = await keyChroma(source, key);
  const trimmed = await sharp(keyed).trim({ threshold: 1 }).png().toBuffer();
  await sharp(trimmed).resize({ height, withoutEnlargement: false }).webp({ quality: 86, alphaQuality: 90 }).toFile(target);
}

export async function portrait(spriteFile, backdrop, target) {
  ensureDir(target);
  const meta = await sharp(spriteFile).metadata();
  // Upper body: the top 42% of a standing figure, scaled past the portrait width and centered.
  const cropHeight = Math.round(meta.height * 0.42);
  const upper = await sharp(spriteFile).extract({ left: 0, top: 0, width: meta.width, height: cropHeight }).png().toBuffer();
  let scaled = await sharp(upper).resize({ width: 900, height: 940, fit: "inside" }).png().toBuffer();
  let sm = await sharp(scaled).metadata();
  if (sm.width > 768) {
    scaled = await sharp(scaled).extract({ left: Math.round((sm.width - 768) / 2), top: 0, width: 768, height: sm.height }).png().toBuffer();
    sm = await sharp(scaled).metadata();
  }
  const base = await sharp(backdrop).resize(768, 1024, { fit: "cover" }).modulate({ brightness: 0.92 }).blur(2.2).png().toBuffer();
  const glow = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024"><defs><radialGradient id="g" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#fff6dc" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0b0712" stop-opacity="0.55"/></linearGradient></defs><rect width="768" height="1024" fill="url(#g)"/><rect width="768" height="1024" fill="url(#v)"/></svg>`);
  await sharp(base)
    .composite([
      { input: glow },
      { input: scaled, left: Math.round((768 - sm.width) / 2), top: Math.max(0, 1024 - sm.height) },
    ])
    .webp({ quality: 84 })
    .toFile(target);
}

export async function image(source, target, width, height) {
  ensureDir(target);
  await sharp(source).resize(Number(width), Number(height), { fit: "cover", position: "attention" }).webp({ quality: 82 }).toFile(target);
}

async function run(op, args) {
  if (op === "sprite") return sprite(args[0], args[1], args[2] ? Number(args[2]) : 900, args[3] ?? "green");
  if (op === "portrait") return portrait(args[0], args[1], args[2]);
  if (op === "image") return image(args[0], args[1], args[2], args[3]);
  throw new Error(`Unknown op ${op}`);
}

const [, , op, ...rest] = process.argv;
if (op === "batch") {
  const jobs = JSON.parse(readFileSync(rest[0], "utf8"));
  for (const job of jobs) {
    if (!existsSync(job.args[0])) { console.warn(`missing ${job.args[0]}`); continue; }
    await run(job.op, job.args);
    console.log(`${job.op} -> ${job.args[job.op === "image" ? 1 : job.op === "portrait" ? 2 : 1]}`);
  }
} else if (op) {
  await run(op, rest);
}
