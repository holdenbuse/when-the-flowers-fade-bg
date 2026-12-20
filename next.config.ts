import { existsSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";

// Optional cut-outs are discovered at build time. Missing ones use the
// illustration immediately, without a failed request on first encounter.
const sprites = ["enemy-sprites", "boss-sprites"].flatMap(folder => {
  const dir = "public/art/" + folder;
  return existsSync(dir) ? readdirSync(dir).filter(file => file.endsWith(".webp")).map(file => "/art/" + folder + "/" + file) : [];
});

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_CASTLE_SPRITES: sprites.join(",") },
  serverExternalPackages: ["postgres"],
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: { position: "top-left" },
};

export default nextConfig;
